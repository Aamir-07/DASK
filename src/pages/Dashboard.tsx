import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Flame, Sparkles, Target, BookOpen, Plus, Play, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/store/auth";
import { useDataStore } from "@/store/data";
import { Bar, BarChart, ResponsiveContainer } from "recharts";
import { useNavigate } from "react-router-dom";

const useCountUp = (target: number, duration = 1000) => {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    let raf = 0;
    const step = (t: number) => {
      if (start === null) start = t;
      const p = Math.min(1, (t - start) / duration);
      setVal(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
};

const RingProgress = ({ value, size = 90 }: { value: number; size?: number }) => {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="hsl(var(--muted))" strokeWidth="6" fill="none" />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke="url(#ringGrad)"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
      <defs>
        <linearGradient id="ringGrad" x1="0" x2="1">
          <stop offset="0%" stopColor="hsl(239 84% 67%)" />
          <stop offset="100%" stopColor="hsl(258 90% 66%)" />
        </linearGradient>
      </defs>
    </svg>
  );
};

const KpiCard = ({ children, delay = 0 }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="bg-card border border-border rounded-2xl p-6 shadow-card hover:-translate-y-0.5 transition-transform"
  >
    {children}
  </motion.div>
);

const Dashboard = () => {
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const { tasks, heatmap, subjects, subjectHoursWeek, dailyHours, preferences } = useDataStore();
  const todayTasks = tasks.filter((t) => t.date === new Date().toISOString().slice(0, 10));

  // Today's Goal calculation
  const todayIso = new Date().toISOString().slice(5, 10);
  const todayData = dailyHours.find(d => d.date === todayIso);
  const hoursStudiedToday = todayData?.hours || 0;
  const goalHours = preferences.goal;
  const goalPct = goalHours > 0 ? Math.min(100, Math.round((hoursStudiedToday / goalHours) * 100)) : 0;

  const hStudied = Math.floor(hoursStudiedToday);
  const mStudied = Math.round((hoursStudiedToday - hStudied) * 60);
  const hGoal = Math.floor(goalHours);
  const mGoal = Math.round((goalHours - hGoal) * 60);

  // Current Streak Calculation
  let streak = 0;
  let d = new Date();
  for (let i = 0; i < 30; i++) {
    const iso = d.toISOString().slice(5, 10);
    const dayData = dailyHours.find(day => day.date === iso);
    if (dayData && dayData.hours >= goalHours) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else if (i === 0) {
      // If today is not met yet, check yesterday
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }

  // Subjects this week
  const subjectsStudiedThisWeek = subjectHoursWeek.filter(s => s.thisWeek > 0).length || subjects.length;

  // Schedule Fit
  const thisWeekTasks = tasks.filter(t => {
    const taskDate = new Date(t.date);
    const now = new Date();
    const diff = now.getTime() - taskDate.getTime();
    return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
  });
  const completedThisWeek = thisWeekTasks.filter(t => t.done).length;
  const fitPct = thisWeekTasks.length > 0 ? Math.round((completedThisWeek / thisWeekTasks.length) * 100) : 87;

  const focus = useCountUp(fitPct);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Greeting */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-hero p-6 md:p-8 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_white_0,_transparent_60%)] opacity-10" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-white/70">{today}</p>
            <h1 className="font-display text-2xl md:text-4xl font-bold mt-1">
              Good morning, {user?.name?.split(" ")[0] ?? "there"}
            </h1>
            <p className="text-white/80 mt-1 text-sm md:text-base">You're {goalPct}% to today's study goal. Let's finish strong.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => navigate("/session")} className="bg-white text-slate-900 hover:bg-white/90 rounded-xl">
              <Play className="h-4 w-4 mr-1" /> Start Session
            </Button>
            <Button onClick={() => navigate("/planner")} variant="ghost" className="text-white border border-white/30 hover:bg-white/10 rounded-xl">
              <Plus className="h-4 w-4 mr-1" /> Add Task
            </Button>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard delay={0.05}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Today's Goal</p>
              <p className="font-display text-3xl font-bold mt-1 font-mono">
                {hStudied > 0 ? `${hStudied}h ` : ""}{mStudied}m
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                of {hGoal > 0 ? `${hGoal}h ` : ""}{mGoal > 0 ? `${mGoal}m` : ""}
              </p>
            </div>
            <div className="relative grid place-items-center">
              <RingProgress value={goalPct} />
              <span className="absolute font-mono text-sm font-bold">{goalPct}%</span>
            </div>
          </div>
        </KpiCard>
        <KpiCard delay={0.1}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Current Streak</p>
              <p className="font-display text-3xl font-bold mt-1 font-mono">{streak} <span className="text-base text-muted-foreground">days</span></p>
              <p className="text-xs text-success mt-1 font-medium">Personal best!</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-warning/10 grid place-items-center">
              <Flame className="h-7 w-7 text-warning" />
            </div>
          </div>
        </KpiCard>
        <KpiCard delay={0.15}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Subjects</p>
              <p className="font-display text-3xl font-bold mt-1 font-mono">{subjectsStudiedThisWeek}</p>
              <p className="text-xs text-muted-foreground mt-1">this week</p>
            </div>
            <div className="h-14 w-20">
              <ResponsiveContainer>
                <BarChart data={subjectHoursWeek}>
                  <Bar dataKey="thisWeek" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </KpiCard>
        <KpiCard delay={0.2}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Schedule Fit</p>
              <p className="font-display text-3xl font-bold mt-1 font-mono text-success">{Math.round(focus)}%</p>
              <p className="text-xs text-muted-foreground mt-1">based on past weeks</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-gradient-brand grid place-items-center text-white">
              <Brain className="h-7 w-7" />
            </div>
          </div>
        </KpiCard>
      </div>

      {/* AI insight banner */}
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-card border border-border rounded-2xl p-5 shadow-card border-l-4 border-l-primary flex items-start gap-4"
      >
        <div className="h-10 w-10 rounded-xl bg-gradient-soft grid place-items-center text-primary shrink-0">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="font-display font-semibold">Quick Insight</p>
          <p className="text-sm text-muted-foreground mt-1">
            Based on your patterns, <span className="text-foreground font-medium">Mathematics</span> needs <span className="text-primary font-semibold">20% more focus</span> this week. Best window: 9–11am.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => navigate("/ai-suggestions")} className="hidden md:inline-flex">
          View Plan
        </Button>
      </motion.div>

      {/* Heatmap + Sessions */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-display font-semibold text-lg">Weekly Study Heatmap</h3>
              <p className="text-xs text-muted-foreground">Past 7 days · time blocks (5h spans)</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              Less
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-3 w-3 rounded-sm" style={{ background: `hsl(239 84% ${85 - i * 12}%)` }} />
              ))}
              More
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
              <div key={d} className="space-y-1.5">
                <p className="text-xs text-muted-foreground text-center font-medium">{d}</p>
                {heatmap[i].map((b, j) => (
                  <motion.div
                    key={j}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: (i + j) * 0.02 }}
                    className="aspect-square rounded-md"
                    style={{
                      background:
                        b.intensity === 0
                          ? "hsl(var(--muted))"
                          : `hsl(239 84% ${85 - b.intensity * 12}%)`,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-lg">Today's Sessions</h3>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="space-y-3">
            {todayTasks.length === 0 && (
              <p className="text-sm text-muted-foreground py-8 text-center">No sessions scheduled.</p>
            )}
            {todayTasks.map((t, i) => {
              const sub = subjects.find(s => s.id === t.subjectId) ?? subjects[0];
              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors"
                >
                  <div className="h-10 w-1.5 rounded-full" style={{ background: sub.color }} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${t.done ? "line-through text-muted-foreground" : ""}`}>
                      {t.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {String(t.startHour).padStart(2, "0")}:00 · {t.duration}m
                    </p>
                  </div>
                  <span
                    className="text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded-full"
                    style={{ background: sub.soft, color: sub.color }}
                  >
                    {sub.name.split(" ")[0]}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;