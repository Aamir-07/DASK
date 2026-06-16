import type { SUBJECTS } from "@/mock/data";

type Subject = (typeof SUBJECTS)[number];

export type Urgency = "high" | "medium" | "low";

export interface WeakSpot {
  subjectId: string;
  name: string;
  urgency: Urgency;
  score: number;
}

export interface SubjectScore {
  subjectId: string;
  name: string;
  score: number;
}

interface PlanInput {
  subjects: Subject[];
  subjectProgress: Array<{ id: string; name: string; studied: number; target: number; pct: number }>;
  radarProficiency: Array<{ subject: string; score: number }>;
  subjectHoursWeek: Array<{ subject: string; thisWeek: number; lastWeek: number }>;
  preferences: { duration: number; goal: number };
  heatmap: Array<Array<{ day: number; block: number; intensity: number }>>;
}

const shortName = (name: string) => name.split(" ")[0];

export const scoreSubject = (
  subject: Subject,
  subjectProgress: PlanInput["subjectProgress"],
  radarProficiency: PlanInput["radarProficiency"],
  subjectHoursWeek: PlanInput["subjectHoursWeek"]
): number => {
  const progress = subjectProgress.find((p) => p.id === subject.id);
  const radar = radarProficiency.find((r) => r.subject === shortName(subject.name));
  const hours = subjectHoursWeek.find((h) => h.subject === shortName(subject.name));

  const progressGap = progress ? 100 - progress.pct : 50;
  const radarGap = radar ? 100 - radar.score : 50;
  const hoursGap =
    hours && hours.lastWeek > 0
      ? Math.max(0, ((hours.lastWeek - hours.thisWeek) / hours.lastWeek) * 100)
      : hours
        ? Math.max(0, 30 - hours.thisWeek * 3)
        : 30;

  return progressGap * 0.4 + radarGap * 0.35 + hoursGap * 0.25;
};

export const scoreToUrgency = (score: number): Urgency => {
  if (score >= 55) return "high";
  if (score >= 35) return "medium";
  return "low";
};

export const computeWeakSpots = (input: PlanInput): WeakSpot[] => {
  return input.subjects
    .map((subject) => {
      const score = scoreSubject(subject, input.subjectProgress, input.radarProficiency, input.subjectHoursWeek);
      return {
        subjectId: subject.id,
        name: subject.name,
        urgency: scoreToUrgency(score),
        score,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(5, input.subjects.length));
};

export const generateWeeklyPlan = (input: PlanInput) => {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const timeSlots = ["08:00", "11:00", "16:00"];

  if (input.subjects.length === 0) {
    return days.map((day) => ({ day, blocks: [] as Array<{ time: string; subjectId: string; duration: number }> }));
  }

  const ranked = input.subjects
    .map((subject) => ({
      subjectId: subject.id,
      score: scoreSubject(subject, input.subjectProgress, input.radarProficiency, input.subjectHoursWeek),
    }))
    .sort((a, b) => b.score - a.score);

  const durationBase = input.preferences.duration;

  return days.map((day, dayIdx) => {
    const isWeekend = dayIdx >= 5;
    const blockCount = isWeekend ? 2 : 3;

    const blocks = Array.from({ length: blockCount }, (_, slotIdx) => {
      const subjectIdx =
        slotIdx === 0
          ? dayIdx % ranked.length
          : (dayIdx + slotIdx + 1) % ranked.length;
      const { subjectId, score } = ranked[subjectIdx];
      const progress = input.subjectProgress.find((p) => p.id === subjectId);
      const needsMore = progress ? progress.pct < 60 : score >= 40;
      const duration = Math.round(durationBase * (needsMore ? 1.25 : 1));

      return {
        time: timeSlots[slotIdx],
        subjectId,
        duration: Math.min(120, Math.max(30, duration)),
      };
    });

    return { day, blocks };
  });
};

export const computeOptimalHours = (heatmap: PlanInput["heatmap"]) => {
  const blockToHour = [7, 9, 12, 15, 18, 21];
  const hourFocus: Record<number, number> = {};

  heatmap.forEach((dayRow) => {
    dayRow.forEach((cell) => {
      const hour = blockToHour[cell.block] ?? 12;
      hourFocus[hour] = (hourFocus[hour] ?? 0) + cell.intensity;
    });
  });

  return Array.from({ length: 12 }, (_, i) => {
    const hour = i + 7;
    const totalIntensity = hourFocus[hour] ?? 0;
    const maxPossible = heatmap.length * 4;
    const focus = maxPossible > 0 ? Math.round(20 + (totalIntensity / maxPossible) * 80) : 40 + Math.round(Math.sin(i / 2) * 25);
    return { hour: `${hour}h`, focus: Math.min(100, Math.max(15, focus)) };
  });
};

export const generateRecommendations = (input: PlanInput) => {
  const weakSpots = computeWeakSpots(input);
  const optimal = computeOptimalHours(input.heatmap);
  const peak = optimal.reduce((best, cur) => (cur.focus > best.focus ? cur : best), optimal[0]);
  const peakHour = parseInt(peak.hour, 10);

  return weakSpots.slice(0, 5).map((spot, i) => {
    const progress = input.subjectProgress.find((p) => p.id === spot.subjectId);
    const hours = input.subjectHoursWeek.find((h) => h.subject === shortName(spot.name));

    let text = "";
    if (spot.urgency === "high") {
      text = progress && progress.pct < 50
        ? `Add ${input.preferences.duration} mins around ${peakHour}:00 for ${spot.name} — only ${progress.pct}% of weekly target completed.`
        : `${spot.name} needs urgent attention. Schedule 2 focused review blocks this week.`;
    } else if (spot.urgency === "medium") {
      text = hours && hours.thisWeek < hours.lastWeek
        ? `${spot.name} study time dropped ${Math.round(hours.lastWeek - hours.thisWeek)}h vs last week. Add a review session.`
        : `Maintain momentum in ${spot.name} with one extra ${input.preferences.duration}-min session.`;
    } else {
      text = `Strong progress in ${spot.name}. Keep current pace and reinforce with light revision.`;
    }

    return {
      id: `r_${spot.subjectId}_${i}`,
      subjectId: spot.subjectId,
      text,
      urgency: spot.urgency,
    };
  });
};

export const computeConfidence = (
  subjectProgress: PlanInput["subjectProgress"],
  dailyHours: Array<{ date: string; hours: number }>
): number => {
  const activeDays = dailyHours.filter((d) => d.hours > 0).length;
  const avgProgress =
    subjectProgress.length > 0
      ? subjectProgress.reduce((sum, p) => sum + p.pct, 0) / subjectProgress.length
      : 0;
  const dataCoverage = Math.min(100, (activeDays / 30) * 100);
  return Math.round(dataCoverage * 0.5 + avgProgress * 0.3 + 20);
};

export const getBestFocusWindow = (optimalHours: Array<{ hour: string; focus: number }>) => {
  const sorted = [...optimalHours].sort((a, b) => b.focus - a.focus);
  const best = sorted[0];
  const hour = parseInt(best.hour, 10);
  const next = sorted.find((o) => parseInt(o.hour, 10) === hour + 1 || parseInt(o.hour, 10) === hour + 2);
  const endHour = next ? parseInt(next.hour, 10) + 1 : hour + 2;
  const avgFocus = Math.round((best.focus + (next?.focus ?? best.focus)) / 2);
  const format = (h: number) => (h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`);
  return { label: `${format(hour)}–${format(endHour)}`, avgFocus };
};
