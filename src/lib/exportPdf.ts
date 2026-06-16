import { jsPDF } from "jspdf";
import { useAuth } from "@/store/auth";
import { useDataStore } from "@/store/data";
import { computeWeakSpots, getBestFocusWindow, computeOptimalHours } from "@/lib/aiEngine";

const addSection = (doc: jsPDF, title: string, y: number) => {
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(title, 14, y);
  doc.setFont("helvetica", "normal");
  return y + 8;
};

const addLine = (doc: jsPDF, text: string, y: number, indent = 14) => {
  doc.setFontSize(10);
  const lines = doc.splitTextToSize(text, 180);
  doc.text(lines, indent, y);
  return y + lines.length * 5 + 2;
};

export const downloadPdf = (doc: jsPDF, filename: string) => {
  doc.save(filename);
};

export const buildUserDataPdf = (): jsPDF => {
  const user = useAuth.getState().user;
  const state = useDataStore.getState();
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("NeuroPlan — Study Data Export", 14, y);
  y += 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Exported: ${new Date().toLocaleString()}`, 14, y);
  y += 6;
  if (user) {
    doc.text(`Student: ${user.name} (${user.email})`, 14, y);
    y += 10;
  }

  y = addSection(doc, "Subjects", y);
  state.subjects.forEach((s) => {
    const progress = state.subjectProgress.find((p) => p.id === s.id);
    y = addLine(doc, `• ${s.name}: ${progress?.studied ?? 0}h studied / ${progress?.target ?? 30}h target (${progress?.pct ?? 0}%)`, y);
  });
  y += 4;

  y = addSection(doc, "Study Tasks", y);
  if (state.tasks.length === 0) {
    y = addLine(doc, "No tasks recorded.", y);
  } else {
    state.tasks.forEach((t) => {
      const sub = state.subjects.find((s) => s.id === t.subjectId);
      y = addLine(doc, `• [${t.done ? "Done" : "Pending"}] ${t.title} — ${sub?.name ?? "Unknown"} (${t.date}, ${t.duration}m)`, y);
    });
  }
  y += 4;

  y = addSection(doc, "Weekly Study Plan", y);
  state.aiWeeklyPlan.forEach((day) => {
    if (day.blocks.length === 0) {
      y = addLine(doc, `${day.day}: No blocks scheduled`, y);
    } else {
      const blocks = day.blocks
        .map((b) => {
          const sub = state.subjects.find((s) => s.id === b.subjectId);
          return `${b.time} ${sub?.name ?? "?"} (${b.duration}m)`;
        })
        .join(", ");
      y = addLine(doc, `${day.day}: ${blocks}`, y);
    }
  });
  y += 4;

  y = addSection(doc, "AI Recommendations", y);
  state.aiRecommendations.forEach((r) => {
    const sub = state.subjects.find((s) => s.id === r.subjectId);
    y = addLine(doc, `• [${r.urgency.toUpperCase()}] ${sub?.name ?? "?"}: ${r.text}`, y);
  });
  y += 4;

  y = addSection(doc, "Focus Weak Spots", y);
  const weakSpots = computeWeakSpots(state);
  weakSpots.forEach((w) => {
    y = addLine(doc, `• ${w.name}: ${w.urgency.toUpperCase()} priority (score ${Math.round(w.score)})`, y);
  });
  y += 4;

  y = addSection(doc, "Preferences", y);
  y = addLine(doc, `Daily goal: ${state.preferences.goal}h | Session duration: ${state.preferences.duration} min`, y);

  return doc;
};

export const buildWeeklyReportPdf = (): jsPDF => {
  const user = useAuth.getState().user;
  const state = useDataStore.getState();
  const doc = new jsPDF();
  const optimal = computeOptimalHours(state.heatmap);
  const bestWindow = getBestFocusWindow(optimal);
  const weakSpots = computeWeakSpots(state);
  const totalHours = state.dailyHours.slice(-7).reduce((sum, d) => sum + d.hours, 0);
  let y = 20;

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("NeuroPlan — Weekly Report", 14, y);
  y += 10;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Week ending: ${new Date().toLocaleDateString()}`, 14, y);
  y += 6;
  if (user) doc.text(`Prepared for: ${user.name}`, 14, y);
  y += 12;

  y = addSection(doc, "Summary", y);
  y = addLine(doc, `Total study hours (last 7 days): ${totalHours.toFixed(1)}h`, y);
  y = addLine(doc, `Best focus window: ${bestWindow.label} (${bestWindow.avgFocus}% avg focus)`, y);
  y = addLine(doc, `Daily goal: ${state.preferences.goal}h`, y);
  y += 4;

  y = addSection(doc, "Subject Progress", y);
  state.subjectProgress.forEach((p) => {
    y = addLine(doc, `• ${p.name}: ${p.studied}h / ${p.target}h (${p.pct}%)`, y);
  });
  y += 4;

  y = addSection(doc, "Focus Weak Spots", y);
  weakSpots.forEach((w) => {
    y = addLine(doc, `• ${w.name} — ${w.urgency.toUpperCase()}`, y);
  });
  y += 4;

  y = addSection(doc, "AI Tips", y);
  state.aiRecommendations.slice(0, 3).forEach((r) => {
    y = addLine(doc, `• ${r.text}`, y);
  });

  return doc;
};

export const exportUserDataPdf = () => {
  const doc = buildUserDataPdf();
  downloadPdf(doc, `neuroplan_export_${new Date().toISOString().slice(0, 10)}.pdf`);
};

export const exportWeeklyReportPdf = () => {
  const doc = buildWeeklyReportPdf();
  downloadPdf(doc, `neuroplan_weekly_report_${new Date().toISOString().slice(0, 10)}.pdf`);
};
