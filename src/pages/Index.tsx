import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart2,
  Bell,
  BrainCircuit,
  Calendar,
  Flame,
  LineChart,
  Sparkles,
  Target,
  Timer,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const PHRASES = ["Stop stressing over schedules.", "Focus on what matters.", "Your personal study toolkit."];

const useTypewriter = (phrases: string[]) => {
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [del, setDel] = useState(false);

  useEffect(() => {
    const phrase = phrases[i];
    const speed = del ? 40 : 80;
    const t = setTimeout(() => {
      if (!del && text === phrase) {
        setTimeout(() => setDel(true), 1800);
        return;
      }
      if (del && text === "") {
        setDel(false);
        setI((n) => (n + 1) % phrases.length);
        return;
      }
      setText(del ? phrase.slice(0, text.length - 1) : phrase.slice(0, text.length + 1));
    }, speed);
    return () => clearTimeout(t);
  }, [text, del, i, phrases]);

  return text;
};

const features = [
  { icon: Calendar, title: "Smart Scheduling", desc: "We'll help you block out time for every subject without burning out." },
  { icon: BrainCircuit, title: "Personalised Plans", desc: "A schedule that fits around your actual life, not the other way around." },
  { icon: BarChart2, title: "Simple Analytics", desc: "Easy-to-read charts so you know exactly where you stand." },
  { icon: Sparkles, title: "Flexible Adjustments", desc: "Missed a session? No problem. It's easy to shift things around." },
  { icon: Flame, title: "Habit Tracking", desc: "Keep the momentum going with visual progress trackers." },
  { icon: Bell, title: "Helpful Reminders", desc: "Get a little nudge when it's time to hit the books." },
];

const steps = [
  { icon: Target, title: "Set goals", desc: "Tell us what you're studying and how much time you have." },
  { icon: Sparkles, title: "Get a plan", desc: "We'll draft a schedule that makes sense for you." },
  { icon: Timer, title: "Study", desc: "Use the built-in timer to stay on track." },
  { icon: LineChart, title: "Improve", desc: "See what's working and adjust your plan." },
];

const developers = [
  {
    name: "Devansh Mishra",
    role: "Full‑Stack Developer",
    blurb: "Owns core product flows, routing, and feature integration across the app.",
  },
  {
    name: "Syed Faizaan Uddin",
    role: "Frontend & UI Developer",
    blurb: "Focuses on UX polish, responsive layouts, and accessible component behaviour.",
  },
  {
    name: "Kutbuddin Bohra",
    role: "Backend & Data Developer",
    blurb: "Works on data modeling, analytics structures, and system reliability foundations.",
  },
  {
    name: "Aamir Husain",
    role: "Data Engineer",
    blurb: "Builds learning recommendations and data-driven insights for study planning.",
  },
];

const FloatingCard = ({ icon: Icon, title, value, delay, className = "" }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.6 }}
    className={`absolute glass border border-white/20 rounded-2xl px-4 py-3 shadow-glow ${className}`}
    style={{ animation: `float 4s ease-in-out infinite ${delay}s` }}
  >
    <div className="flex items-center gap-3">
      <div className="h-10 w-10 rounded-xl bg-gradient-brand grid place-items-center text-white">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs text-white/70">{title}</p>
        <p className="text-lg font-bold text-white font-mono">{value}</p>
      </div>
    </div>
  </motion.div>
);

const Index = () => {
  const text = useTypewriter(PHRASES);

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="fixed top-0 inset-x-0 z-30 glass border-b border-border">
        <div className="container flex items-center justify-between h-16">
          <Logo />
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#how" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#footer" className="hover:text-foreground transition-colors">Contact</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link to="/register">
              <Button size="sm" className="bg-gradient-brand hover:opacity-90">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero bg-200 animate-gradient-shift opacity-95" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_hsl(258_90%_66%/0.4),transparent_60%)]" />
        <div className="container relative grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-white space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Data-driven study plans
            </motion.div>
            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-extrabold leading-[1.05]">
              {text}
              <span className="inline-block w-1 h-12 md:h-16 bg-white align-middle ml-1 animate-pulse" />
            </h1>
            <p className="text-lg text-white/80 max-w-lg leading-relaxed">
              NeuroPlan takes the guesswork out of your schedule. Just set your goals, and we'll help you figure out what to study and when.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/register">
                <Button size="lg" className="bg-white text-slate-900 hover:bg-white/90 h-12 px-6 rounded-xl font-semibold">
                  Get Started <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
              <a href="#how">
                <Button size="lg" variant="ghost" className="text-white border border-white/30 hover:bg-white/10 h-12 px-6 rounded-xl">
                  See How It Works
                </Button>
              </a>
            </div>
          </div>

          <div className="relative h-[440px] hidden lg:block">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0 grid place-items-center"
            >
              <img src="/calendar.png" alt="Study Planner Calendar" className="h-72 w-72 object-contain drop-shadow-2xl hover:scale-105 transition-transform duration-500 rounded-3xl" />
            </motion.div>

          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 container">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-sm font-semibold text-primary uppercase tracking-wider">Features</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold mt-2">Everything you need to stay on track</h2>
          <p className="text-muted-foreground mt-4">A practical tool that works the way you actually study.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="group relative bg-card border border-border rounded-2xl p-6 hover:shadow-card transition-all hover:-translate-y-1"
            >
              <div className="h-12 w-12 rounded-xl bg-gradient-soft grid place-items-center mb-4 group-hover:bg-gradient-brand group-hover:text-primary-foreground transition-all">
                <f.icon className="h-6 w-6 text-primary group-hover:text-primary-foreground" />
              </div>
              <h3 className="font-display font-semibold text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Developers */}
      <section id="developers" className="py-24 bg-muted/30">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-sm font-semibold text-primary uppercase tracking-wider">Developers</p>
            <h2 className="font-display text-3xl md:text-5xl font-bold mt-2">Meet the team behind NeuroPlan</h2>
            <p className="text-muted-foreground mt-4">Built by a small team focused on clarity, consistency, and student-first UX.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {developers.map((d, i) => {
              const initials = d.name
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase())
                .join("");
              return (
                <motion.div
                  key={d.name}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.06 }}
                  className="bg-card border border-border rounded-2xl p-6 shadow-card"
                >
                  <div className="h-12 w-12 rounded-2xl bg-gradient-brand text-white grid place-items-center font-mono font-bold">
                    {initials}
                  </div>
                  <h3 className="font-display font-semibold text-lg mt-4">{d.name}</h3>
                  <p className="text-sm font-medium text-primary mt-1">{d.role}</p>
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{d.blurb}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-24 bg-muted/30">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-sm font-semibold text-primary uppercase tracking-wider">How it works</p>
            <h2 className="font-display text-3xl md:text-5xl font-bold mt-2">How to use NeuroPlan</h2>
          </div>
          <div className="grid md:grid-cols-4 gap-6 relative">
            <div className="hidden md:block absolute top-7 left-[12%] right-[12%] h-px bg-gradient-to-r from-transparent via-border to-transparent" />
            {steps.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative text-center"
              >
                <div className="relative z-10 h-14 w-14 mx-auto rounded-2xl bg-gradient-brand text-white grid place-items-center shadow-glow">
                  <s.icon className="h-6 w-6" />
                </div>
                <p className="text-xs font-mono text-muted-foreground mt-4">STEP {i + 1}</p>
                <h3 className="font-display font-semibold text-lg mt-1">{s.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 container">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-hero p-10 md:p-16 text-center text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,_white_0,_transparent_50%)] opacity-20" />
          <div className="relative">
            <h2 className="font-display text-3xl md:text-5xl font-bold">Ready to get organized?</h2>
            <p className="text-white/80 mt-3 max-w-xl mx-auto">Start taking control of your study schedule today.</p>
            <Link to="/register">
              <Button size="lg" className="mt-6 bg-white text-slate-900 hover:bg-white/90 h-12 px-8 rounded-xl font-semibold">
                Start free <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="footer" className="border-t border-border py-10">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <Logo />
          <p>© {new Date().getFullYear()} NeuroPlan. Developed by Devansh Mishra, Syed Faizaan Uddin, Kutbuddin Bohra, Aamir Husain.</p>
          <div className="flex gap-5">
            <a href="#" className="hover:text-foreground">Privacy</a>
            <a href="#" className="hover:text-foreground">Terms</a>
            <a href="#" className="hover:text-foreground">Docs</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
