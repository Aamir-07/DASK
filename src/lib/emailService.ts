import emailjs from "@emailjs/browser";
import { useAuth } from "@/store/auth";
import { useDataStore } from "@/store/data";
import { computeWeakSpots } from "@/lib/aiEngine";
import { buildWeeklyReportPdf } from "@/lib/exportPdf";

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID ?? "";
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID ?? "";
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY ?? "";

export const getLocalDateString = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const getLocalTimeString = (date = new Date()) =>
  `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

const isEmailJsConfigured = () => !!(SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY);

const getRecipientEmail = () => useAuth.getState().user?.email?.trim() ?? "";

const dispatchEmail = async (payload: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachment?: { filename: string; content: string };
}) => {
  try {
    const response = await fetch("/api/send-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.ok) return;
  } catch {
    // Fall through to EmailJS when the local email server is not running.
  }

  if (!isEmailJsConfigured()) {
    throw new Error(
      "Email is not configured. Start the email server (npm run email-server) or add VITE_EMAILJS_* keys to .env."
    );
  }

  await emailjs.send(
    SERVICE_ID,
    TEMPLATE_ID,
    {
      to_email: payload.to,
      subject: payload.subject,
      message: payload.text,
      html_message: payload.html,
      user_name: useAuth.getState().user?.name ?? "Student",
    },
    { publicKey: PUBLIC_KEY }
  );
};

export const buildTipsRemindersContent = () => {
  const state = useDataStore.getState();
  const user = useAuth.getState().user;
  const weakSpots = computeWeakSpots(state);

  const tips = state.aiRecommendations
    .slice(0, 5)
    .map((r) => {
      const sub = state.subjects.find((s) => s.id === r.subjectId);
      return `• [${r.urgency.toUpperCase()}] ${sub?.name ?? "Subject"}: ${r.text}`;
    })
    .join("\n");

  const reminders = state.tasks
    .filter((t) => !t.done)
    .slice(0, 8)
    .map((t) => {
      const sub = state.subjects.find((s) => s.id === t.subjectId);
      return `• ${t.title} (${sub?.name ?? "Subject"}) — ${t.date} at ${t.startHour}:00`;
    })
    .join("\n");

  const weakSpotLines = weakSpots
    .map((w) => `• ${w.name}: ${w.urgency.toUpperCase()} priority`)
    .join("\n");

  const text = [
    `Hello ${user?.name ?? "Student"},`,
    "",
    "Here are your personalised AI tips and study reminders from NeuroPlan:",
    "",
    "AI TIPS",
    tips || "• No AI tips yet — visit AI Suggestions to generate your plan.",
    "",
    "STUDY REMINDERS",
    reminders || "• No pending tasks — add tasks in Study Planner.",
    "",
    "FOCUS WEAK SPOTS",
    weakSpotLines || "• All subjects are on track.",
    "",
    `Daily study goal: ${state.preferences.goal}h`,
    "",
    "— NeuroPlan",
  ].join("\n");

  const html = text
    .split("\n")
    .map((line) => (line ? `<p>${line}</p>` : "<br/>"))
    .join("");

  return { subject: "NeuroPlan — AI Tips & Study Reminders", text, html };
};

export const buildDailyScheduleContent = (scheduleDate: string) => {
  const state = useDataStore.getState();
  const user = useAuth.getState().user;
  const dayPlan = state.aiWeeklyPlan.find((d) => {
    const dayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
      new Date(scheduleDate).toLocaleDateString("en-US", { weekday: "short" })
    );
    const planIndex = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(d.day);
    return planIndex === (dayIndex + 6) % 7;
  });

  const tasksToday = state.tasks.filter((t) => t.date === scheduleDate && !t.done);
  const blocks = dayPlan?.blocks ?? [];

  const scheduleLines = [
    ...blocks.map((b) => {
      const sub = state.subjects.find((s) => s.id === b.subjectId);
      return `• ${b.time} — ${sub?.name ?? "Subject"} (${b.duration} min)`;
    }),
    ...tasksToday.map((t) => {
      const sub = state.subjects.find((s) => s.id === t.subjectId);
      return `• ${t.startHour}:00 — ${t.title} (${sub?.name ?? "Subject"}, ${t.duration} min)`;
    }),
  ];

  const text = [
    `Hello ${user?.name ?? "Student"},`,
    "",
    `Your study schedule for ${scheduleDate}:`,
    "",
    scheduleLines.length > 0 ? scheduleLines.join("\n") : "• No sessions scheduled. Open Study Planner to add tasks.",
    "",
    `Daily goal: ${state.preferences.goal}h | Session length: ${state.preferences.duration} min`,
    "",
    "— NeuroPlan",
  ].join("\n");

  const html = text
    .split("\n")
    .map((line) => (line ? `<p>${line}</p>` : "<br/>"))
    .join("");

  return { subject: `NeuroPlan — Daily Schedule (${scheduleDate})`, text, html };
};

export const buildWeeklyReportContent = () => {
  const state = useDataStore.getState();
  const user = useAuth.getState().user;
  const weakSpots = computeWeakSpots(state);
  const totalHours = state.dailyHours.slice(-7).reduce((sum, d) => sum + d.hours, 0);

  const progressLines = state.subjectProgress
    .map((p) => `• ${p.name}: ${p.studied}h / ${p.target}h (${p.pct}%)`)
    .join("\n");

  const weakLines = weakSpots.map((w) => `• ${w.name}: ${w.urgency.toUpperCase()}`).join("\n");

  const tipLines = state.aiRecommendations
    .slice(0, 3)
    .map((r) => `• ${r.text}`)
    .join("\n");

  const text = [
    `Hello ${user?.name ?? "Student"},`,
    "",
    "Your NeuroPlan weekly report:",
    "",
    `Total study hours (last 7 days): ${totalHours.toFixed(1)}h`,
    `Daily goal: ${state.preferences.goal}h`,
    "",
    "SUBJECT PROGRESS",
    progressLines || "• No subject data yet.",
    "",
    "FOCUS WEAK SPOTS",
    weakLines || "• All subjects on track.",
    "",
    "AI TIPS",
    tipLines || "• Generate your AI plan for personalised tips.",
    "",
    "A PDF copy of this report is attached.",
    "",
    "— NeuroPlan",
  ].join("\n");

  const html = text
    .split("\n")
    .map((line) => (line ? `<p>${line}</p>` : "<br/>"))
    .join("");

  return { subject: "NeuroPlan — Weekly Report (Sunday)", text, html };
};

export const sendTipsRemindersEmail = async () => {
  const to = getRecipientEmail();
  if (!to) throw new Error("Add your email in Settings → Profile and save.");

  const { subject, text, html } = buildTipsRemindersContent();
  await dispatchEmail({ to, subject, html, text });
};

export const sendDailyScheduleEmail = async (scheduleDate: string) => {
  const to = getRecipientEmail();
  if (!to) throw new Error("Add your email in Settings → Profile and save.");

  const { subject, text, html } = buildDailyScheduleContent(scheduleDate);
  await dispatchEmail({ to, subject, html, text });
};

export const sendWeeklyReportEmail = async () => {
  const to = getRecipientEmail();
  if (!to) throw new Error("Add your email in Settings → Profile and save.");

  const { subject, text, html } = buildWeeklyReportContent();
  const pdfDoc = buildWeeklyReportPdf();
  const pdfBase64 = pdfDoc.output("datauristring").split(",")[1];

  await dispatchEmail({
    to,
    subject,
    html,
    text,
    attachment: {
      filename: `neuroplan_weekly_report_${getLocalDateString()}.pdf`,
      content: pdfBase64,
    },
  });
};

export const wasEmailSent = (key: string) =>
  localStorage.getItem(`neuroplan_email_sent_${key}`) === "1";

export const markEmailSent = (key: string) =>
  localStorage.setItem(`neuroplan_email_sent_${key}`, "1");
