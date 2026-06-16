export const SUBJECTS = [
  { id: "math", name: "Mathematics", color: "hsl(239 84% 67%)", soft: "hsl(239 84% 67% / 0.12)" },
  { id: "sci", name: "Chemistry", color: "hsl(160 84% 39%)", soft: "hsl(160 84% 39% / 0.12)" },
  { id: "his", name: "Social Science", color: "hsl(38 92% 50%)", soft: "hsl(38 92% 50% / 0.12)" },
  { id: "eng", name: "English", color: "hsl(258 90% 66%)", soft: "hsl(258 90% 66% / 0.12)" },
  { id: "cs", name: "Computer Science", color: "hsl(199 89% 48%)", soft: "hsl(199 89% 48% / 0.12)" },
  { id: "phy", name: "Physics", color: "hsl(350 89% 60%)", soft: "hsl(350 89% 60% / 0.12)" },
];

export const subjectById = (id: string) => SUBJECTS.find((s) => s.id === id) ?? SUBJECTS[0];

export type Priority = "high" | "medium" | "low";

export interface StudyTask {
  id: string;
  subjectId: string;
  title: string;
  date: string; // ISO date
  startHour: number; // 0-23
  duration: number; // minutes
  priority: Priority;
  done: boolean;
  notes?: string;
}

const today = new Date();
const iso = (offset = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

export const TASKS: StudyTask[] = [
  { id: "t1", subjectId: "math", title: "Integration — practice set", date: iso(0), startHour: 9, duration: 90, priority: "high", done: false },
  { id: "t2", subjectId: "phy", title: "Wave optics — quick revision", date: iso(0), startHour: 11, duration: 60, priority: "medium", done: false },
  { id: "t3", subjectId: "eng", title: "English essay — 2nd draft", date: iso(0), startHour: 14, duration: 75, priority: "medium", done: true },
  { id: "t4", subjectId: "cs", title: "Data Structures: Trees", date: iso(0), startHour: 16, duration: 90, priority: "high", done: false },
  { id: "t5", subjectId: "sci", title: "Chemistry practical file", date: iso(1), startHour: 10, duration: 60, priority: "low", done: false },
  { id: "t6", subjectId: "his", title: "Indian Independence timeline", date: iso(1), startHour: 13, duration: 45, priority: "medium", done: false },
  { id: "t7", subjectId: "math", title: "Linear algebra — problem set", date: iso(2), startHour: 9, duration: 90, priority: "high", done: false },
  { id: "t8", subjectId: "cs", title: "Algorithms — sorting practice", date: iso(2), startHour: 15, duration: 60, priority: "medium", done: false },
  { id: "t9", subjectId: "eng", title: "English vocabulary practice", date: iso(3), startHour: 8, duration: 30, priority: "low", done: false },
  { id: "t10", subjectId: "phy", title: "Electromagnetism — numericals", date: iso(4), startHour: 10, duration: 75, priority: "high", done: false },
];

// Daily hours over last 30 days
export const dailyHours = Array.from({ length: 30 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (29 - i));
  const base = 2 + Math.sin(i / 3) * 1.2 + Math.random() * 1.5;
  return {
    date: d.toISOString().slice(5, 10),
    hours: Math.max(0, Math.round(base * 10) / 10),
  };
});

export const subjectHoursWeek = SUBJECTS.slice(0, 6).map((s) => ({
  subject: s.name.split(" ")[0],
  thisWeek: Math.round(2 + Math.random() * 8),
  lastWeek: Math.round(2 + Math.random() * 8),
}));

export const radarProficiency = SUBJECTS.slice(0, 6).map((s) => ({
  subject: s.name.split(" ")[0],
  score: 50 + Math.round(Math.random() * 45),
}));

export const productivityArea = Array.from({ length: 14 }, (_, i) => ({
  day: `D${i + 1}`,
  productivity: 40 + Math.round(Math.sin(i / 2) * 20 + Math.random() * 20),
}));

// Heatmap: 7 days x 6 time blocks (5..23 in chunks)
export const heatmap = Array.from({ length: 7 }, (_, day) =>
  Array.from({ length: 6 }, (_, block) => ({
    day,
    block,
    intensity: Math.round(Math.random() * 4),
  }))
);

export const subjectProgress = SUBJECTS.slice(0, 6).map((s) => {
  const studied = Math.round(5 + Math.random() * 25);
  const target = 30;
  return {
    id: s.id,
    name: s.name,
    color: s.color,
    studied,
    target,
    pct: Math.round((studied / target) * 100),
  };
});

export const aiRecommendations = [
  { id: "r1", subjectId: "math", text: "Add 30 mins in the morning for Mathematics — your retention peaks 9–11am.", urgency: "high" as const },
  { id: "r2", subjectId: "his", text: "Social Science has dropped this week. Schedule 2 review blocks.", urgency: "medium" as const },
  { id: "r3", subjectId: "cs", text: "Strong momentum in Computer Science — keep the pace and add 1 weekly project hour.", urgency: "low" as const },
  { id: "r4", subjectId: "eng", text: "Move English essays to evenings (7–9pm) where you score 18% higher.", urgency: "medium" as const },
  { id: "r5", subjectId: "phy", text: "Physics quiz scores are trending down. Focus on optics and practice numericals.", urgency: "high" as const },
];

export const aiWeeklyPlan = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => ({
  day,
  blocks: [
    { time: "08:00", subjectId: SUBJECTS[i % SUBJECTS.length].id, duration: 60 },
    { time: "11:00", subjectId: SUBJECTS[(i + 1) % SUBJECTS.length].id, duration: 90 },
    { time: "16:00", subjectId: SUBJECTS[(i + 2) % SUBJECTS.length].id, duration: 60 },
  ],
}));

export const optimalHours = Array.from({ length: 12 }, (_, i) => ({
  hour: `${i + 7}h`,
  focus: Math.round(30 + Math.sin(i / 2) * 30 + Math.random() * 20),
}));