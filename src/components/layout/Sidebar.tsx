import { NavLink, useLocation } from "react-router-dom";
import { BarChart2, Calendar, Home, MessageSquare, Settings, Sparkles, Timer, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { motion } from "framer-motion";

const items = [
  { to: "/dashboard", label: "Dashboard", icon: Home },
  { to: "/planner", label: "Study Planner", icon: Calendar },
  { to: "/progress", label: "Progress Tracker", icon: BarChart2 },
  { to: "/ai-suggestions", label: "AI Suggestions", icon: Sparkles },
  { to: "/chatbot", label: "AI Chatbot", icon: MessageSquare },
  { to: "/session", label: "Study Sessions", icon: Timer },
  { to: "/settings", label: "Settings", icon: Settings },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export const Sidebar = ({ open, onClose }: Props) => {
  const location = useLocation();
  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-foreground/30 backdrop-blur-sm z-30 lg:hidden"
        />
      )}
      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 h-screen z-40 bg-sidebar border-r border-sidebar-border w-64 shrink-0 transition-transform duration-300 flex flex-col",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-sidebar-border">
          <Logo to="/dashboard" />
          <button
            className="lg:hidden p-2 rounded-md hover:bg-sidebar-accent"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-thin">
          {items.map((item, i) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <motion.div
                key={item.to}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <NavLink
                  to={item.to}
                  onClick={onClose}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                    active
                      ? "bg-gradient-brand text-primary-foreground shadow-glow"
                      : "text-sidebar-foreground hover:bg-sidebar-accent"
                  )}
                >
                  <Icon className="h-4.5 w-4.5 h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              </motion.div>
            );
          })}
        </nav>
        <div className="p-4 border-t border-sidebar-border">
          <div className="rounded-2xl p-4 bg-gradient-soft">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold">AI Coach</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your focus is up <span className="text-success font-semibold">12%</span> this week. Keep going!
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};