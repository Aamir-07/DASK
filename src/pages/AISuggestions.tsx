import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Brain, RefreshCw, Sparkles, TrendingDown, TrendingUp, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDataStore } from "@/store/data";
import { computeConfidence, computeWeakSpots, getBestFocusWindow } from "@/lib/aiEngine";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";

const Card = ({ children, className = "" }: any) => (
  <div className={`bg-card border border-border rounded-2xl p-6 shadow-card ${className}`}>{children}</div>
);

const urgencyStyle = (u: string) =>
  u === "high" ? "bg-danger/10 text-danger" : u === "medium" ? "bg-warning/10 text-warning" : "bg-success/10 text-success";

const AISuggestions = () => {
  const [loading, setLoading] = useState(false);
  const {
    aiRecommendations,
    aiWeeklyPlan,
    optimalHours,
    subjects: storeSubjects,
    subjectProgress,
    radarProficiency,
    subjectHoursWeek,
    dailyHours,
    heatmap,
    preferences,
    aiWeakSpots,
    aiConfidence,
    generateAIPlan,
  } = useDataStore();
  const [filter, setFilter] = useState<string>("all");
  const weakSpots =
    aiWeakSpots.length > 0
      ? aiWeakSpots
      : computeWeakSpots({
          subjects: storeSubjects,
          subjectProgress,
          radarProficiency,
          subjectHoursWeek,
          preferences,
          heatmap,
        });
  const confidence = aiConfidence ?? computeConfidence(subjectProgress, dailyHours);
  const bestWindow = getBestFocusWindow(optimalHours);
  const recs = filter === "all" ? aiRecommendations : aiRecommendations.filter((r) => r.subjectId === filter);
  const availableSubjectIds = Array.from(new Set(aiRecommendations.map((r) => r.subjectId)));

  const regen = async () => {
    setLoading(true);
    await generateAIPlan();
    setLoading(false);
  };

  useEffect(() => {
    const isEmpty = aiWeeklyPlan.every((day) => day.blocks.length === 0);
    if (isEmpty && storeSubjects.length > 0) {
      regen();
    }
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-hero p-6 md:p-8 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_right,_white_0,_transparent_60%)] opacity-15" />
        <div className="relative flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2.5, repeat: Infinity }} className="h-14 w-14 rounded-2xl bg-white/15 backdrop-blur-md grid place-items-center">
              <Brain className="h-7 w-7" />
            </motion.div>
            <div>
              <p className="text-xs uppercase tracking-wider text-white/70 font-mono">Data-driven insights</p>
              <h1 className="font-display text-2xl md:text-3xl font-bold mt-1">Your Weekly Study Plan</h1>
            </div>
          </div>
          <Button onClick={regen} disabled={loading} className="bg-white text-slate-900 hover:bg-white/90 rounded-xl">
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Regenerating..." : "Regenerate Plan"}
          </Button>
        </div>
      </div>

      {/* Featured weekly plan */}
      <Card>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-semibold text-lg">Personalised Weekly Plan</h3>
              <span className="inline-flex items-center gap-1 text-[10px] uppercase font-mono tracking-wider px-2 py-1 rounded-full bg-gradient-soft text-primary">
                <Sparkles className="h-3 w-3" /> Auto-generated
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Adapted from your last 30 days of behaviour</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">Confidence</span>
            <div className="h-2 w-32 bg-muted rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${confidence}%` }} transition={{ duration: 1.4 }} className="h-full bg-gradient-brand rounded-full" />
            </div>
            <span className="font-mono text-sm font-bold text-primary">{confidence}%</span>
          </div>
        </div>
        {loading ? (
          <div className="grid grid-cols-7 gap-3">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 bg-muted rounded animate-pulse" />
                <div className="h-16 bg-muted rounded-xl animate-pulse" />
                <div className="h-16 bg-muted rounded-xl animate-pulse" />
                <div className="h-16 bg-muted rounded-xl animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {aiWeeklyPlan.map((day, i) => (
              <motion.div key={day.day} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{day.day}</p>
                <div className="space-y-2">
                  {day.blocks.map((b, j) => {
                    const sub = storeSubjects.find(s => s.id === b.subjectId) ?? storeSubjects[0];
                    return (
                      <div key={j} className="rounded-xl p-3 border" style={{ background: sub.soft, borderColor: sub.color + "33" }}>
                        <p className="text-[11px] font-mono font-semibold" style={{ color: sub.color }}>{b.time}</p>
                        <p className="text-xs font-medium mt-0.5 truncate">{sub.name}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{b.duration}m</p>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </Card>

      {/* Insight cards */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card>
          <div className="flex items-center gap-2 mb-1">
            <Zap className="h-4 w-4 text-primary" />
            <h4 className="font-display font-semibold">Optimal Study Time</h4>
          </div>
          <p className="text-xs text-muted-foreground mb-4">Your peak focus windows</p>
          <div className="h-32">
            <ResponsiveContainer>
              <BarChart data={optimalHours}>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="hour" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }} />
                <Bar dataKey="focus" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-sm mt-3"><span className="font-semibold">Best: {bestWindow.label}</span> · {bestWindow.avgFocus}% avg focus</p>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="h-4 w-4 text-danger" />
            <h4 className="font-display font-semibold">Focus Weak Spots</h4>
          </div>
          <p className="text-xs text-muted-foreground mb-4">Subjects needing attention</p>
          <div className="space-y-2">
            {weakSpots.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add subjects to see focus analysis.</p>
            ) : (
              weakSpots.map((x) => (
                <div key={x.subjectId} className="flex items-center justify-between p-2.5 rounded-xl bg-muted/40">
                  <span className="text-sm font-medium">{x.name}</span>
                  <span className={`text-[10px] uppercase font-mono px-2 py-1 rounded-full ${urgencyStyle(x.urgency)}`}>{x.urgency}</span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="h-4 w-4 text-success" />
            <h4 className="font-display font-semibold">Productivity Pattern</h4>
          </div>
          <p className="text-xs text-muted-foreground mb-4">Weekly heatmap</p>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 7 * 4 }).map((_, i) => {
              const intensity = Math.round(Math.random() * 4);
              return (
                <div
                  key={i}
                  className="aspect-square rounded-md"
                  style={{
                    background: intensity === 0 ? "hsl(var(--muted))" : `hsl(258 90% ${85 - intensity * 12}%)`,
                  }}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
            <span>Mon</span><span>Sun</span>
          </div>
        </Card>
      </div>

      {/* Recommendations feed */}
      <Card>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 className="font-display font-semibold text-lg">Recommendations</h3>
          <div className="flex gap-2">
            <button onClick={() => setFilter("all")} className={`px-3 py-1.5 rounded-full text-xs font-medium border ${filter === "all" ? "bg-foreground text-background border-transparent" : "border-border"}`}>All</button>
            {availableSubjectIds.map((id) => {
              const s = storeSubjects.find(sub => sub.id === id) ?? storeSubjects[0];
              return (
                <button key={id} onClick={() => setFilter(id)} className={`px-3 py-1.5 rounded-full text-xs font-medium border ${filter === id ? "border-transparent text-white" : "border-border"}`} style={filter === id ? { background: s.color } : {}}>
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-3">
          {recs.map((r, i) => {
            const sub = storeSubjects.find(s => s.id === r.subjectId) ?? storeSubjects[0];
            return (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-4 p-4 rounded-xl border border-border hover:border-primary/40 transition-all"
              >
                <div className="h-10 w-10 rounded-xl grid place-items-center shrink-0" style={{ background: sub.soft, color: sub.color }}>
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-semibold" style={{ color: sub.color }}>{sub.name}</span>
                    <span className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded-full ${urgencyStyle(r.urgency)}`}>{r.urgency}</span>
                  </div>
                  <p className="text-sm">{r.text}</p>
                </div>
                <Button size="sm" variant="outline">Apply</Button>
              </motion.div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export default AISuggestions;