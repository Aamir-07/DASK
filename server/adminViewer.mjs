import { listUsers, getLoginLogs } from "./db.mjs";

const ADMIN_USER = process.env.DB_ADMIN_USER || "admin";
const ADMIN_PASS = process.env.DB_ADMIN_PASS || "neuroplan123";
const COOKIE_NAME = "neuroplan_admin";

export const verifyAdminCredentials = (user, pass) =>
  user === ADMIN_USER && pass === ADMIN_PASS;

export const isAdminAuthenticated = (req) => {
  const cookie = req.headers.cookie || "";
  const match = cookie.match(new RegExp(`${COOKIE_NAME}=([^;]+)`));
  return match?.[1] === Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString("base64");
};

export const adminAuthCookie = () =>
  `${COOKIE_NAME}=${Buffer.from(`${ADMIN_USER}:${ADMIN_PASS}`).toString("base64")}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`;

const layout = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — NeuroPlan Database</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; min-height: 100vh; }
    .wrap { max-width: 1100px; margin: 0 auto; padding: 2rem 1.5rem; }
    h1 { font-size: 1.75rem; margin-bottom: 0.25rem; }
    .sub { color: #94a3b8; font-size: 0.9rem; margin-bottom: 2rem; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; }
    h2 { font-size: 1.1rem; margin-bottom: 1rem; color: #93c5fd; }
    table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    th, td { text-align: left; padding: 0.6rem 0.75rem; border-bottom: 1px solid #334155; }
    th { color: #94a3b8; font-weight: 600; text-transform: uppercase; font-size: 0.7rem; letter-spacing: 0.05em; }
    tr:hover td { background: #273449; }
    .login-box { max-width: 400px; margin: 4rem auto; }
    label { display: block; font-size: 0.85rem; color: #94a3b8; margin-bottom: 0.35rem; }
    input { width: 100%; padding: 0.65rem 0.75rem; border-radius: 8px; border: 1px solid #475569; background: #0f172a; color: #fff; margin-bottom: 1rem; }
    button, .btn { background: #3b82f6; color: #fff; border: none; padding: 0.65rem 1.25rem; border-radius: 8px; cursor: pointer; font-weight: 600; text-decoration: none; display: inline-block; }
    button:hover, .btn:hover { background: #2563eb; }
    .err { color: #f87171; font-size: 0.85rem; margin-bottom: 1rem; }
    .badge { display: inline-block; background: #14532d; color: #86efac; padding: 0.2rem 0.5rem; border-radius: 6px; font-size: 0.75rem; }
    .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem; }
    code { background: #0f172a; padding: 0.15rem 0.4rem; border-radius: 4px; font-size: 0.8rem; }
  </style>
</head>
<body><div class="wrap">${body}</div></body>
</html>`;

export const renderLoginPage = (error = "") =>
  layout(
    "Login",
    `<div class="login-box card">
      <h1>NeuroPlan Database</h1>
      <p class="sub">Sign in to view your SQLite tables in the browser.</p>
      ${error ? `<p class="err">${error}</p>` : ""}
      <form method="POST" action="/admin/login">
        <label for="user">User ID</label>
        <input id="user" name="user" type="text" placeholder="admin" required />
        <label for="pass">Password</label>
        <input id="pass" name="pass" type="password" placeholder="••••••••" required />
        <button type="submit">Login</button>
      </form>
      <p class="sub" style="margin-top:1.5rem;margin-bottom:0">
        Default: <code>admin</code> / <code>neuroplan123</code><br/>
        Change via <code>DB_ADMIN_USER</code> and <code>DB_ADMIN_PASS</code> in .env
      </p>
    </div>`
  );

export const renderDatabasePanel = () => {
  const users = listUsers();
  const logs = getLoginLogs(100);

  const userRows = users.length
    ? users
        .map(
          (u) => `<tr>
        <td><code>${u.id.slice(0, 8)}…</code></td>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td>${u.grade ?? "—"}</td>
        <td>${(u.subjects ?? []).join(", ") || "—"}</td>
        <td>${u.createdAt ? new Date(u.createdAt).toLocaleString() : "—"}</td>
        <td>${u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "—"}</td>
      </tr>`
        )
        .join("")
    : `<tr><td colspan="7" style="text-align:center;color:#94a3b8">No users yet — register in the app first.</td></tr>`;

  const logRows = logs.length
    ? logs
        .map(
          (l) => `<tr>
        <td>${l.id}</td>
        <td>${l.name}</td>
        <td>${l.email}</td>
        <td>${new Date(l.logged_in_at).toLocaleString()}</td>
      </tr>`
        )
        .join("")
    : `<tr><td colspan="4" style="text-align:center;color:#94a3b8">No login history yet.</td></tr>`;

  return layout(
    "Database Viewer",
    `<div class="top">
      <div>
        <h1>NeuroPlan Database Viewer</h1>
        <p class="sub">SQLite file: <code>server/data/neuroplan.db</code> <span class="badge">Connected</span></p>
      </div>
      <a class="btn" href="/admin/logout">Logout</a>
    </div>

    <div class="card">
      <h2>Table: users (${users.length} rows)</h2>
      <table>
        <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Grade</th><th>Subjects</th><th>Created</th><th>Last Login</th></tr></thead>
        <tbody>${userRows}</tbody>
      </table>
    </div>

    <div class="card">
      <h2>Table: login_logs (${logs.length} rows)</h2>
      <table>
        <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Logged In At</th></tr></thead>
        <tbody>${logRows}</tbody>
      </table>
    </div>`
  );
};
