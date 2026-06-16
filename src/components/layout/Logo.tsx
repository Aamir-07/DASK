import { Brain } from "lucide-react";
import { Link } from "react-router-dom";

export const Logo = ({ to = "/" }: { to?: string }) => (
  <Link to={to} className="flex items-center gap-2 group">
    <div className="relative">
      <div className="absolute inset-0 bg-gradient-brand rounded-xl blur-md opacity-60 group-hover:opacity-90 transition-opacity" />
      <img src="/calendar.png" alt="NeuroPlan Logo" className="relative h-9 w-9 rounded-xl object-contain shadow-sm" />
    </div>
    <span className="font-display font-bold text-lg tracking-tight">
      Neuro<span className="text-gradient-brand">Plan</span>
    </span>
  </Link>
);