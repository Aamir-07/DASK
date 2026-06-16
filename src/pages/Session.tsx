import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Brain, Pause, Play, RotateCcw, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useDataStore } from "@/store/data";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

const MODES = {
  work: { label: "Focus", duration: 25 * 60 },
  short: { label: "Short Break", duration: 5 * 60 },
  long: { label: "Long Break", duration: 15 * 60 },
};

const moods = ["Tired", "Okay", "Good", "Great", "Peak"];

const Session = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<keyof typeof MODES>("work");
  const [seconds, setSeconds] = useState(MODES.work.duration);
  const [running, setRunning] = useState(false);
  const [mood, setMood] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState(0);
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const ref = useRef<number | null>(null);

  const { tasks, subjects, completeSession } = useDataStore();
  const todayTasks = tasks.filter(t => t.date === new Date().toISOString().slice(0, 10) && !t.done);
  const [selectedItem, setSelectedItem] = useState<string>(todayTasks[0]?.id || `free_${subjects[0]?.id}`);

  const isTask = selectedItem && !selectedItem.startsWith("free_");
  const activeTask = isTask ? todayTasks.find(t => t.id === selectedItem) : null;
  const activeSubjectId = isTask ? activeTask?.subjectId : selectedItem.replace("free_", "");
  const activeSubject = subjects.find(s => s.id === activeSubjectId) ?? subjects[0];

  useEffect(() => {
    if (!running) return;
    ref.current = window.setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          setRunning(false);
          setDone(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (ref.current) window.clearInterval(ref.current);
    };
  }, [running]);

  const switchMode = (m: keyof typeof MODES) => {
    setMode(m);
    setSeconds(MODES[m].duration);
    setRunning(false);
  };

  const reset = () => {
    setSeconds(MODES[mode].duration);
    setRunning(false);
  };

  const total = MODES[mode].duration;
  const pct = ((total - seconds) / total) * 100;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  const radius = 140;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ;

  const closeDone = () => {
    setDone(false);
    setAnalyzing(true);
    completeSession(activeTask?.id || null, Math.round(MODES[mode].duration / 60));
    setTimeout(() => {
      setAnalyzing(false);
      navigate("/dashboard");
    }, 2400);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="h-16 flex items-center justify-between px-6 border-b border-border">
        <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Exit
        </Button>
        <p className="font-display font-semibold">Focus Mode</p>
        <ThemeToggle />
      </header>

      <div className="grid lg:grid-cols-[1fr_360px] min-h-[calc(100vh-4rem)]">
        <div className="flex flex-col items-center justify-center p-8 space-y-8">
          <Tabs value={mode} onValueChange={(v) => switchMode(v as any)}>
            <TabsList>
              <TabsTrigger value="work">Focus</TabsTrigger>
              <TabsTrigger value="short">Short Break</TabsTrigger>
              <TabsTrigger value="long">Long Break</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative">
            <svg width={340} height={340} className="-rotate-90">
              <circle cx={170} cy={170} r={radius} stroke="hsl(var(--muted))" strokeWidth="14" fill="none" />
              <motion.circle
                cx={170}
                cy={170}
                r={radius}
                stroke="url(#timerGrad)"
                strokeWidth="14"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
              <defs>
                <linearGradient id="timerGrad" x1="0" x2="1">
                  <stop offset="0%" stopColor="hsl(239 84% 67%)" />
                  <stop offset="100%" stopColor="hsl(258 90% 66%)" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">{MODES[mode].label}</p>
              <p className="font-display text-7xl font-bold font-mono mt-2">
                {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
              </p>
              <p className="text-sm text-muted-foreground mt-2">{activeSubject.name} · {activeTask ? activeTask.title : "Free Study"}</p>
            </div>
          </div>

          <div className="flex gap-3">
            <Button size="lg" onClick={() => setRunning(!running)} className="bg-gradient-brand h-12 px-8 rounded-xl">
              {running ? <><Pause className="h-5 w-5 mr-2" /> Pause</> : <><Play className="h-5 w-5 mr-2" /> Start</>}
            </Button>
            <Button size="lg" variant="outline" onClick={reset} className="h-12 rounded-xl">
              <RotateCcw className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <aside className="border-l border-border bg-card/40 p-6 space-y-6">
          <div>
            <h3 className="font-display font-semibold mb-2">Current Focus</h3>
            <Select value={selectedItem} onValueChange={setSelectedItem}>
              <SelectTrigger className="w-full bg-gradient-soft border-primary/20 h-auto p-3 text-left flex flex-col items-start gap-1">
                <p className="text-sm font-medium">{activeTask ? activeTask.title : "Free Study"}</p>
                <p className="text-xs text-muted-foreground">{activeSubject.name} · {activeTask ? activeTask.duration : 0} min planned</p>
              </SelectTrigger>
              <SelectContent>
                {todayTasks.length > 0 && (
                  <>
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Today's Tasks</div>
                    {todayTasks.map(t => (
                      <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                    ))}
                  </>
                )}
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-1">Free Study Subjects</div>
                {subjects.map(s => (
                  <SelectItem key={`free_${s.id}`} value={`free_${s.id}`}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <h3 className="font-display font-semibold mb-2">Notes</h3>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Capture insights..." rows={5} />
          </div>

          <div>
            <h3 className="font-display font-semibold mb-2">Mood Check</h3>
            <div className="flex gap-2">
              {moods.map((m, i) => (
                <button
                  key={m}
                  onClick={() => setMood(i)}
                  className={`h-11 px-3 rounded-xl text-sm font-medium border transition-all ${mood === i ? "border-primary bg-gradient-soft scale-105" : "border-border hover:border-primary/40"}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display font-semibold mb-2">Difficulty</h3>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => setDifficulty(n)}>
                  <Star
                    className="h-7 w-7"
                    fill={n <= difficulty ? "hsl(var(--warning))" : "transparent"}
                    stroke={n <= difficulty ? "hsl(var(--warning))" : "hsl(var(--muted-foreground))"}
                  />
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <Dialog open={done} onOpenChange={setDone}>
        <DialogContent className="text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="h-20 w-20 mx-auto rounded-full bg-success/15 grid place-items-center">
            <svg width={48} height={48} viewBox="0 0 24 24" fill="none">
              <motion.path
                d="M5 12l5 5L20 7"
                stroke="hsl(var(--success))"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              />
            </svg>
          </motion.div>
          <h3 className="font-display text-2xl font-bold mt-4">Session Complete!</h3>
          <p className="text-sm text-muted-foreground">{Math.floor(MODES[mode].duration / 60)} min · {activeSubject.name}</p>
          <Button onClick={closeDone} className="bg-gradient-brand mt-4">Update Study Data</Button>
        </DialogContent>
      </Dialog>

      <Dialog open={analyzing} onOpenChange={() => {}}>
        <DialogContent className="text-center py-10">
          <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 1.4, repeat: Infinity }} className="h-16 w-16 mx-auto rounded-2xl bg-gradient-brand grid place-items-center text-white">
            <Brain className="h-8 w-8" />
          </motion.div>
          <p className="font-display text-lg font-semibold mt-4">Saving your progress...</p>
          <p className="text-sm text-muted-foreground mt-1">Updating your schedule.</p>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Session;