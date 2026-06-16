import { motion } from "framer-motion";
import { BrainCircuit, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/layout/Logo";

export const AuthLayout = ({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}) => (
  <div className="min-h-screen grid lg:grid-cols-2 bg-background">
    {/* Decorative panel */}
    <div className="relative hidden lg:flex flex-col justify-between p-10 overflow-hidden bg-gradient-hero text-white">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_hsl(258_90%_66%/0.6),transparent_60%)]" />
      {/* Animated neural network svg */}
      <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 400 400">
        {Array.from({ length: 24 }).map((_, i) => {
          const x = (i % 6) * 70 + 30;
          const y = Math.floor(i / 6) * 100 + 40;
          return (
            <g key={i}>
              <motion.circle
                cx={x}
                cy={y}
                r={4}
                fill="white"
                initial={{ opacity: 0.3 }}
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 2 + (i % 3), repeat: Infinity, delay: i * 0.05 }}
              />
              {i % 6 < 5 && <line x1={x} y1={y} x2={x + 70} y2={y + (i % 2 ? 100 : -100)} stroke="white" strokeOpacity="0.2" strokeWidth="0.5" />}
            </g>
          );
        })}
      </svg>
      <div className="relative">
        <Logo />
      </div>
      <div className="relative space-y-6 max-w-md">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs">
          <Sparkles className="h-3.5 w-3.5" /> Data-driven study schedules
        </div>
        <h2 className="font-display text-4xl font-bold leading-tight">
          A study planner that works the way <em className="not-italic text-white/80">you</em> do.
        </h2>
        <p className="text-white/70">
          NeuroPlan adapts in real time, identifying your best focus windows and shaping a plan around how you actually learn.
        </p>
      </div>
      <p className="relative text-xs text-white/50">© {new Date().getFullYear()} NeuroPlan</p>
    </div>

    {/* Form panel */}
    <div className="flex flex-col">
      <div className="lg:hidden p-6 border-b border-border">
        <Logo />
      </div>
      <div className="flex-1 grid place-items-center p-6 md:p-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <h1 className="font-display text-3xl md:text-4xl font-bold">{title}</h1>
          <p className="text-muted-foreground mt-2">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>
    </div>
  </div>
);