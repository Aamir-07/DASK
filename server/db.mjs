import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { mkdirSync } from "fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, "data");
mkdirSync(dataDir, { recursive: true });

const dbPath = join(dataDir, "neuroplan.db");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    grade TEXT,
    subjects TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    last_login_at TEXT
  );

  CREATE TABLE IF NOT EXISTS login_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    email TEXT NOT NULL,
    logged_in_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

const toUser = (row) => {
  if (!row) return null;
  let subjects = [];
  try {
    subjects = JSON.parse(row.subjects || "[]");
  } catch {
    subjects = [];
  }
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    grade: row.grade ?? undefined,
    subjects,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at ?? undefined,
  };
};

export const findUserByEmail = (email) => {
  const row = db.prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE").get(email);
  return row ? { ...toUser(row), passwordHash: row.password_hash } : null;
};

export const findUserById = (id) => {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  return toUser(row);
};

export const createUser = ({ id, name, email, passwordHash, grade, subjects }) => {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, grade, subjects, created_at, last_login_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, name, email.toLowerCase(), passwordHash, grade ?? null, JSON.stringify(subjects ?? []), now, now);

  db.prepare(
    `INSERT INTO login_logs (user_id, email, logged_in_at) VALUES (?, ?, ?)`
  ).run(id, email.toLowerCase(), now);

  return findUserById(id);
};

export const recordLogin = (userId, email) => {
  const now = new Date().toISOString();
  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(now, userId);
  db.prepare(
    `INSERT INTO login_logs (user_id, email, logged_in_at) VALUES (?, ?, ?)`
  ).run(userId, email.toLowerCase(), now);
  return now;
};

export const updateUserProfile = (id, { name, email, grade }) => {
  const existing = findUserById(id);
  if (!existing) return null;

  const emailTaken = db
    .prepare("SELECT id FROM users WHERE email = ? COLLATE NOCASE AND id != ?")
    .get(email.toLowerCase(), id);
  if (emailTaken) {
    throw new Error("Email is already registered to another account.");
  }

  db.prepare("UPDATE users SET name = ?, email = ?, grade = ? WHERE id = ?").run(
    name,
    email.toLowerCase(),
    grade ?? null,
    id
  );

  return findUserById(id);
};

export const listUsers = () => {
  const rows = db.prepare("SELECT * FROM users ORDER BY created_at DESC").all();
  return rows.map(toUser);
};

export const getLoginLogs = (limit = 50) => {
  return db
    .prepare(
      `SELECT ll.id, ll.user_id, ll.email, ll.logged_in_at, u.name
       FROM login_logs ll
       JOIN users u ON u.id = ll.user_id
       ORDER BY ll.logged_in_at DESC
       LIMIT ?`
    )
    .all(limit);
};

export default db;
