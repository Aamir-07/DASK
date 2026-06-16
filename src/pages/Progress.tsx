import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Clock, FileDown, Star, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDataStore } from "@/store/data";

const Card = ({ children, className = "" }: any) => (
  <div className={`bg-card border border-border rounded-2xl p-6 shadow-card ${className}`}>{children}</div>
);

const Stat = ({ icon: Icon, label, value, sub, color }: any) => (
  <Card>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{label}</p>
        <p className="font-display text-2xl font-bold mt-1 font-mono">{value}</p>
        <p className="text-xs text-muted-foreground mt-1">{sub}</p>
      </div>
      <div className={`h-12 w-12 rounded-xl grid place-items-center ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  </Card>
);

const Progress = () => {
  const { dailyHours, productivityArea, radarProficiency, subjectHoursWeek, subjectProgress, tasks, heatmap } = useDataStore();

  const totalHours = dailyHours.reduce((sum, d) => sum + d.hours, 0).toFixed(1);
  
  const completedTasks = tasks.filter(t => t.done);
  const totalMins = completedTasks.reduce((sum, t) => sum + t.duration, 0);
  const avgSession = completedTasks.length > 0 ? Math.round(totalMins / completedTasks.length) : 0;

  const blockSums = [0, 0, 0, 0, 0, 0];
  heatmap.forEach(day => day.forEach(b => { blockSums[b.block] += b.intensity; }));
  const maxBlock = blockSums.indexOf(Math.max(...blockSums));
  const blockLabels = ["5–9 AM", "9–12 PM", "12–3 PM", "3–6 PM", "6–9 PM", "9 PM+"];
  const peakTime = Math.max(...blockSums) > 0 ? blockLabels[maxBlock] : "N/A";

  const topSubjectProgress = subjectProgress.length > 0
    ? subjectProgress.reduce((prev, current) => (prev.pct > current.pct) ? prev : current, subjectProgress[0])
    : null;
  const topSubject = topSubjectProgress ? topSubjectProgress.name.split(" ")[0] : "N/A";
  const topSubjectPct = topSubjectProgress ? topSubjectProgress.pct : 0;

  const handleExport = () => {
    const data = useDataStore.getState();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `neuroplan_export_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Progress Tracker</h1>
          <p className="text-muted-foreground text-sm mt-1">Visualise your study habits and growth.</p>
        </div>
        <Button variant="outline" onClick={handleExport}><FileDown className="h-4 w-4 mr-2" /> Export Report</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={Clock} label="Total Hours (Mo)" value={totalHours} sub="last 30 days" color="bg-primary/10 text-primary" />
        <Stat icon={Sun} label="Avg Session" value={`${avgSession}m`} sub="based on completed" color="bg-warning/10 text-warning" />
        <Stat icon={Star} label="Peak Time" value={peakTime} sub="based on focus heatmap" color="bg-success/10 text-success" />
        <Stat icon={Star} label="Top Subject" value={topSubject} sub={`${topSubjectPct}% target met`} color="bg-secondary/10 text-secondary" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <h3 className="font-display font-semibold mb-1">Daily Study Hours</h3>
            <p className="text-xs text-muted-foreground mb-4">Last 30 days</p>
            <div className="h-64">
              <ResponsiveContainer>
                <LineChart data={dailyHours}>
                  <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} tickMargin={8} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }} />
                  <Line type="monotone" dataKey="hours" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card>
            <h3 className="font-display font-semibold mb-1">Subject Time Distribution</h3>
            <p className="text-xs text-muted-foreground mb-4">This week vs last week</p>
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={subjectHoursWeek}>
                  <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="subject" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="lastWeek" fill="hsl(var(--muted-foreground) / 0.4)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="thisWeek" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <h3 className="font-display font-semibold mb-1">Subject Proficiency</h3>
            <p className="text-xs text-muted-foreground mb-4">Based on your recent average</p>
            <div className="h-64">
              <ResponsiveContainer>
                <RadarChart data={radarProficiency}>
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                  <Radar dataKey="score" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.4} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card>
            <h3 className="font-display font-semibold mb-1">Productivity Trend</h3>
            <p className="text-xs text-muted-foreground mb-4">14-day rolling focus score</p>
            <div className="h-64">
              <ResponsiveContainer>
                <AreaChart data={productivityArea}>
                  <defs>
                    <linearGradient id="prodGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="hsl(258 90% 66%)" stopOpacity={0.6} />
                      <stop offset="100%" stopColor="hsl(258 90% 66%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12 }} />
                  <Area type="monotone" dataKey="productivity" stroke="hsl(258 90% 66%)" strokeWidth={2.5} fill="url(#prodGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>
      </div>

      <Card>
        <h3 className="font-display font-semibold mb-4">Subject Progress</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-muted-foreground border-b border-border">
                <th className="py-3 font-medium">Subject</th>
                <th className="py-3 font-medium">Hours</th>
                <th className="py-3 font-medium">Target</th>
                <th className="py-3 font-medium w-1/3">Progress</th>
                <th className="py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {subjectProgress.map((s) => {
                const status = s.pct >= 80 ? "On track" : s.pct >= 50 ? "Behind" : "Critical";
                const color = s.pct >= 80 ? "hsl(var(--success))" : s.pct >= 50 ? "hsl(var(--warning))" : "hsl(var(--danger))";
                return (
                  <tr key={s.id} className="border-b border-border last:border-0">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                        <span className="font-medium">{s.name}</span>
                      </div>
                    </td>
                    <td className="py-3 font-mono">{s.studied}h</td>
                    <td className="py-3 font-mono text-muted-foreground">{s.target}h</td>
                    <td className="py-3">
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${s.pct}%` }}
                          transition={{ duration: 1 }}
                          className="h-full rounded-full"
                          style={{ background: color }}
                        />
                      </div>
                    </td>
                    <td className="py-3">
                      <span className="text-xs font-mono px-2 py-1 rounded-full" style={{ background: `${color.replace(")", " / 0.12)")}`, color }}>
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default Progress;