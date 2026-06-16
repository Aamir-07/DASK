import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  SUBJECTS,
  TASKS,
  dailyHours as initialDailyHours,
  subjectHoursWeek as initialSubjectHoursWeek,
  radarProficiency as initialRadarProficiency,
  productivityArea as initialProductivityArea,
  heatmap as initialHeatmap,
  subjectProgress as initialSubjectProgress,
  aiRecommendations as initialAiRecommendations,
  aiWeeklyPlan as initialAiWeeklyPlan,
  optimalHours as initialOptimalHours,
  StudyTask,
} from "@/mock/data";
import {
  computeOptimalHours,
  generateRecommendations,
  generateWeeklyPlan,
} from "@/lib/aiEngine";
import { apiGenerateAIPlan } from "@/lib/api";
import type { WeakSpot } from "@/lib/aiEngine";

interface DataState {
  subjects: typeof SUBJECTS;
  tasks: StudyTask[];
  dailyHours: typeof initialDailyHours;
  subjectHoursWeek: typeof initialSubjectHoursWeek;
  radarProficiency: typeof initialRadarProficiency;
  productivityArea: typeof initialProductivityArea;
  heatmap: typeof initialHeatmap;
  subjectProgress: typeof initialSubjectProgress;
  aiRecommendations: typeof initialAiRecommendations;
  aiWeeklyPlan: typeof initialAiWeeklyPlan;
  optimalHours: typeof initialOptimalHours;
  aiWeakSpots: WeakSpot[];
  aiConfidence: number | null;
  preferences: {
    duration: number;
    goal: number;
    notifications: {
      tipsRemindersEmailDate: string;
      tipsRemindersEmailTime: string;
      weeklyReportEnabled: boolean;
      dailyScheduleDate: string;
      dailyScheduleTime: string;
    };
  };

  // Actions
  addSubject: (subject: typeof SUBJECTS[0]) => void;
  updateSubject: (id: string, updates: Partial<typeof SUBJECTS[0]>) => void;
  deleteSubject: (id: string) => void;
  addTask: (task: StudyTask) => void;
  updateTask: (id: string, updates: Partial<StudyTask>) => void;
  deleteTask: (id: string) => void;
  reorderTasks: (newTasks: StudyTask[]) => void;
  completeSession: (taskId: string | null, durationMinutes: number) => void;
  generateAIPlan: () => Promise<void>;
  updatePreferences: (prefs: Partial<DataState["preferences"]>) => void;
  resetData: () => void;
  initializeUserStore: (selectedSubjectIds: string[]) => void;
}

const initialState = {
  subjects: SUBJECTS,
  tasks: TASKS,
  dailyHours: initialDailyHours,
  subjectHoursWeek: initialSubjectHoursWeek,
  radarProficiency: initialRadarProficiency,
  productivityArea: initialProductivityArea,
  heatmap: initialHeatmap,
  subjectProgress: initialSubjectProgress,
  aiRecommendations: initialAiRecommendations,
  aiWeeklyPlan: initialAiWeeklyPlan,
  optimalHours: initialOptimalHours,
  aiWeakSpots: [],
  aiConfidence: null,
  preferences: {
    duration: 25,
    goal: 4,
    notifications: {
      tipsRemindersEmailDate: new Date().toISOString().slice(0, 10),
      tipsRemindersEmailTime: "09:00",
      weeklyReportEnabled: false,
      dailyScheduleDate: new Date().toISOString().slice(0, 10),
      dailyScheduleTime: "08:00",
    },
  },
};

export const useDataStore = create<DataState>()(
  persist(
    (set, get) => ({
      ...initialState,

      addSubject: (subject) => set((state) => {
        const shortName = subject.name.split(" ")[0];
        return {
          subjects: [...state.subjects, subject],
          subjectHoursWeek: [
            ...state.subjectHoursWeek,
            { subject: shortName, thisWeek: 0, lastWeek: 0 }
          ],
          radarProficiency: [
            ...state.radarProficiency,
            { subject: shortName, score: 0 }
          ],
          subjectProgress: [
            ...state.subjectProgress,
            {
              id: subject.id,
              name: subject.name,
              color: subject.color,
              studied: 0,
              target: 30,
              pct: 0
            }
          ]
        };
      }),
      updateSubject: (id, updates) => set((state) => {
        const prevSubject = state.subjects.find(s => s.id === id);
        const prevShortName = prevSubject ? prevSubject.name.split(" ")[0] : "";
        const updatedSubjects = state.subjects.map(s => s.id === id ? { ...s, ...updates } : s);
        const updatedSubject = updatedSubjects.find(s => s.id === id);
        const newShortName = updatedSubject ? updatedSubject.name.split(" ")[0] : "";

        return {
          subjects: updatedSubjects,
          subjectHoursWeek: state.subjectHoursWeek.map(s => s.subject === prevShortName ? { ...s, subject: newShortName } : s),
          radarProficiency: state.radarProficiency.map(s => s.subject === prevShortName ? { ...s, subject: newShortName } : s),
          subjectProgress: state.subjectProgress.map(s => s.id === id ? { ...s, name: updatedSubject?.name || s.name, color: updatedSubject?.color || s.color } : s),
        };
      }),
      deleteSubject: (id) => set((state) => {
        const targetSubject = state.subjects.find(s => s.id === id);
        const shortName = targetSubject ? targetSubject.name.split(" ")[0] : "";
        return {
          subjects: state.subjects.filter(s => s.id !== id),
          tasks: state.tasks.filter(t => t.subjectId !== id), // Cascade delete tasks
          subjectHoursWeek: state.subjectHoursWeek.filter(s => s.subject !== shortName),
          radarProficiency: state.radarProficiency.filter(s => s.subject !== shortName),
          subjectProgress: state.subjectProgress.filter(s => s.id !== id),
          aiRecommendations: state.aiRecommendations.filter(r => r.subjectId !== id),
          aiWeeklyPlan: state.aiWeeklyPlan.map(day => ({
            ...day,
            blocks: day.blocks.filter(b => b.subjectId !== id)
          })),
        };
      }),

      addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),

      updateTask: (id, updates) =>
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        })),

      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        })),

      reorderTasks: (newTasks) => set({ tasks: newTasks }),

      completeSession: (taskId, durationMinutes) =>
        set((state) => {
          const tasks = [...state.tasks];
          if (taskId) {
            const taskIndex = tasks.findIndex((t) => t.id === taskId);
            if (taskIndex !== -1) {
              tasks[taskIndex] = { ...tasks[taskIndex], done: true };
            }
          }

          // Update daily hours today
          const today = new Date().toISOString().slice(5, 10);
          let updatedDailyHours = [...state.dailyHours];
          const todayIndex = updatedDailyHours.findIndex((d) => d.date === today);
          if (todayIndex !== -1) {
            updatedDailyHours[todayIndex] = {
              ...updatedDailyHours[todayIndex],
              hours: Number((updatedDailyHours[todayIndex].hours + durationMinutes / 60).toFixed(1)),
            };
          } else {
            updatedDailyHours.push({ date: today, hours: Number((durationMinutes / 60).toFixed(1)) });
            if (updatedDailyHours.length > 30) updatedDailyHours.shift();
          }

          // Update heatmap based on current day and hour
          const date = new Date();
          const day = (date.getDay() + 6) % 7; // Monday = 0, Sunday = 6
          const hour = date.getHours();
          let block = 0;
          if (hour >= 5 && hour < 9) block = 0;
          else if (hour >= 9 && hour < 12) block = 1;
          else if (hour >= 12 && hour < 15) block = 2;
          else if (hour >= 15 && hour < 18) block = 3;
          else if (hour >= 18 && hour < 21) block = 4;
          else block = 5;

          const newHeatmap = JSON.parse(JSON.stringify(state.heatmap));
          const blockItem = newHeatmap[day].find((b: any) => b.block === block);
          if (blockItem) {
            blockItem.intensity = Math.min(4, blockItem.intensity + 1);
          }

          // If a task is associated, update subject progress
          let newSubjectProgress = [...state.subjectProgress];
          if (taskId) {
            const task = tasks.find((t) => t.id === taskId);
            if (task) {
              const subIndex = newSubjectProgress.findIndex((s) => s.id === task.subjectId);
              if (subIndex !== -1) {
                const updatedStudied = newSubjectProgress[subIndex].studied + durationMinutes / 60;
                newSubjectProgress[subIndex] = {
                  ...newSubjectProgress[subIndex],
                  studied: Math.round(updatedStudied * 10) / 10,
                  pct: Math.min(100, Math.round((updatedStudied / newSubjectProgress[subIndex].target) * 100)),
                };
              }
            }
          }

          return { tasks, dailyHours: updatedDailyHours, heatmap: newHeatmap, subjectProgress: newSubjectProgress };
        }),

      generateAIPlan: async () => {
        const state = get();
        const planInput = {
          subjects: state.subjects,
          subjectProgress: state.subjectProgress,
          radarProficiency: state.radarProficiency,
          subjectHoursWeek: state.subjectHoursWeek,
          preferences: state.preferences,
          heatmap: state.heatmap,
          dailyHours: state.dailyHours,
        };

        try {
          const result = await apiGenerateAIPlan(planInput);
          set({
            aiWeeklyPlan: result.aiWeeklyPlan,
            aiRecommendations: result.aiRecommendations,
            optimalHours: result.optimalHours,
            aiWeakSpots: result.weakSpots,
            aiConfidence: result.confidence,
          });
        } catch {
          set({
            aiWeeklyPlan: generateWeeklyPlan(planInput),
            aiRecommendations: generateRecommendations(planInput),
            optimalHours: computeOptimalHours(state.heatmap),
            aiWeakSpots: [],
            aiConfidence: null,
          });
        }
      },

      updatePreferences: (prefs) => set((state) => ({ preferences: { ...state.preferences, ...prefs } })),

      resetData: () => set(initialState),

      initializeUserStore: (selectedSubjectIds) => set((state) => {
        const filteredSubjects = SUBJECTS.filter(s => selectedSubjectIds.includes(s.id));
        const activeSubjects = filteredSubjects.length > 0 ? filteredSubjects : SUBJECTS;

        const tasks: StudyTask[] = [];

        // For a new user, they have studied 0 hours today and over the last 30 days.
        const dailyHours = Array.from({ length: 30 }, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (29 - i));
          return {
            date: d.toISOString().slice(5, 10),
            hours: 0,
          };
        });

        const subjectHoursWeek = activeSubjects.map((s) => ({
          subject: s.name.split(" ")[0],
          thisWeek: 0,
          lastWeek: 0,
        }));

        const radarProficiency = activeSubjects.map((s) => ({
          subject: s.name.split(" ")[0],
          score: 0,
        }));

        const subjectProgress = activeSubjects.map((s) => ({
          id: s.id,
          name: s.name,
          color: s.color,
          studied: 0,
          target: 30,
          pct: 0,
        }));

        const heatmap = Array.from({ length: 7 }, (_, day) =>
          Array.from({ length: 6 }, (_, block) => ({
            day,
            block,
            intensity: 0,
          }))
        );

        const aiRecommendations = initialAiRecommendations.filter(r => 
          selectedSubjectIds.includes(r.subjectId)
        );

        const planInput = {
          subjects: activeSubjects,
          subjectProgress,
          radarProficiency,
          subjectHoursWeek,
          preferences: state.preferences,
          heatmap,
        };

        const aiWeeklyPlan = generateWeeklyPlan(planInput);
        const generatedRecs = generateRecommendations(planInput);
        const finalRecommendations =
          generatedRecs.length > 0
            ? generatedRecs
            : aiRecommendations.length > 0
              ? aiRecommendations
              : generateRecommendations({ ...planInput, subjects: activeSubjects });

        return {
          subjects: activeSubjects,
          tasks,
          dailyHours,
          subjectHoursWeek,
          radarProficiency,
          subjectProgress,
          heatmap,
          aiRecommendations: finalRecommendations,
          aiWeeklyPlan,
          optimalHours: computeOptimalHours(heatmap),
        };
      }),
    }),
    {
      name: "neuroplan-data-store",
    }
  )
);
