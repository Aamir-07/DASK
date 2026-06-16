import express from "express";
import cors from "cors";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import {
  createUser,
  findUserByEmail,
  findUserById,
  getLoginLogs,
  listUsers,
  recordLogin,
  updateUserProfile,
} from "./db.mjs";
import {
  adminAuthCookie,
  isAdminAuthenticated,
  renderDatabasePanel,
  renderLoginPage,
  verifyAdminCredentials,
} from "./adminViewer.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, "..", ".env") });

const app = express();
const PORT = Number(process.env.EMAIL_SERVER_PORT) || 3001;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:5000";
const JWT_SECRET = process.env.JWT_SECRET || "neuroplan-dev-secret-change-in-production";

app.use(cors());
app.use(express.json({ limit: "15mb" }));

const signToken = (userId) => jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: "30d" });

const authMiddleware = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized." });
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    const user = findUserById(payload.sub);
    if (!user) return res.status(401).json({ error: "User not found." });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session." });
  }
};

// ── Auth & database ──────────────────────────────────────────────────────────

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, grade, subjects } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: "Name, email, and password are required." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }

    const existing = findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = createUser({
      id: randomUUID(),
      name: name.trim(),
      email: email.trim(),
      passwordHash,
      grade: grade || null,
      subjects: Array.isArray(subjects) ? subjects : [],
    });

    const token = signToken(user.id);
    res.status(201).json({ user, token });
  } catch (error) {
    console.error("Register failed:", error);
    res.status(500).json({ error: error.message || "Registration failed." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const record = findUserByEmail(email);
    if (!record) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(password, record.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    recordLogin(record.id, record.email);
    const user = findUserById(record.id);
    const token = signToken(user.id);
    res.json({ user, token });
  } catch (error) {
    console.error("Login failed:", error);
    res.status(500).json({ error: error.message || "Login failed." });
  }
});

app.get("/api/auth/me", authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

app.put("/api/auth/profile", authMiddleware, (req, res) => {
  try {
    const { name, email, grade } = req.body;
    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({ error: "Name and email are required." });
    }

    const user = updateUserProfile(req.user.id, {
      name: name.trim(),
      email: email.trim(),
      grade: grade || null,
    });

    res.json({ user });
  } catch (error) {
    const status = error.message?.includes("already registered") ? 409 : 500;
    res.status(status).json({ error: error.message || "Profile update failed." });
  }
});

app.get("/api/users", (_req, res) => {
  res.json({ users: listUsers() });
});

app.get("/api/login-logs", (_req, res) => {
  res.json({ logs: getLoginLogs() });
});

// ── Database web viewer (browser) ────────────────────────────────────────────

app.get("/admin", (req, res) => {
  if (isAdminAuthenticated(req)) {
    res.type("html").send(renderDatabasePanel());
  } else {
    res.type("html").send(renderLoginPage());
  }
});

app.post("/admin/login", express.urlencoded({ extended: true }), (req, res) => {
  const { user, pass } = req.body;
  if (!verifyAdminCredentials(user, pass)) {
    return res.status(401).type("html").send(renderLoginPage("Invalid User ID or password."));
  }
  res.setHeader("Set-Cookie", adminAuthCookie());
  res.redirect("/admin");
});

app.get("/admin/logout", (_req, res) => {
  res.setHeader("Set-Cookie", "neuroplan_admin=; Path=/; Max-Age=0");
  res.redirect("/admin");
});

// ── AI Suggestions (LSTM) ────────────────────────────────────────────────────

app.post("/api/ai/generate", async (req, res) => {
  try {
    const response = await fetch(`${AI_SERVICE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }
    res.json(data);
  } catch (error) {
    console.error("AI service error:", error.message);
    res.status(503).json({
      error: "LSTM AI service unavailable. Run: npm run ai-server (or npm run dev:all)",
    });
  }
});

app.get("/api/ai/health", async (_req, res) => {
  try {
    const response = await fetch(`${AI_SERVICE_URL}/health`);
    const data = await response.json();
    res.json({ ok: true, lstm: data });
  } catch {
    res.status(503).json({ ok: false, error: "LSTM service not running" });
  }
});

// ── Google Gemini Chatbot ────────────────────────────────────────────────────

app.post("/api/ai/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API Key is not configured on the server. Please add GEMINI_API_KEY to your .env file.",
      });
    }

    // Map chat history format to Gemini API format (role: 'user' or 'model')
    const contents = messages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "Error calling Gemini API",
      });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    res.json({ reply });
  } catch (error) {
    console.error("Gemini API error:", error);
    res.status(500).json({ error: error.message || "Failed to generate AI response." });
  }
});


// ── Email ────────────────────────────────────────────────────────────────────

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    database: true,
    aiServiceUrl: AI_SERVICE_URL,
    smtpConfigured: !!(process.env.SMTP_USER && process.env.SMTP_PASS),
  });
});

app.post("/api/send-email", async (req, res) => {
  try {
    const { to, subject, html, text, attachment } = req.body;

    if (!to || !subject) {
      return res.status(400).json({ error: "Missing recipient or subject." });
    }

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(500).json({
        error: "SMTP not configured. Add SMTP_USER and SMTP_PASS to your .env file.",
      });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const mailOptions = {
      from: `"NeuroPlan" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html: html || `<pre>${text ?? ""}</pre>`,
      text: text || undefined,
    };

    if (attachment?.filename && attachment?.content) {
      mailOptions.attachments = [
        {
          filename: attachment.filename,
          content: Buffer.from(attachment.content, "base64"),
        },
      ];
    }

    await transporter.sendMail(mailOptions);
    res.json({ success: true });
  } catch (error) {
    console.error("Email send failed:", error);
    res.status(500).json({ error: error.message || "Failed to send email." });
  }
});

app.listen(PORT, () => {
  console.log(`NeuroPlan server running on http://localhost:${PORT}`);
  console.log(`Database: server/data/neuroplan.db`);
  console.log(`Database viewer: http://localhost:${PORT}/admin`);
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn("Warning: SMTP_USER / SMTP_PASS not set — emails will not send.");
  }
});
