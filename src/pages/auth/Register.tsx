import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, Github, X } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SUBJECTS } from "@/mock/data";
import { useAuth } from "@/store/auth";
import { useDataStore } from "@/store/data";
import { apiRegister } from "@/lib/api";
import { toast } from "sonner";

const Register = () => {
  const navigate = useNavigate();
  const login = useAuth((s) => s.login);
  const initializeUserStore = useDataStore((s) => s.initializeUserStore);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", grade: "" });
  const [subjects, setSubjects] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const toggle = (id: string) =>
    setSubjects((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setError("Please fill all required fields.");
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords don't match.");
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const user = await apiRegister({
        name: form.name,
        email: form.email,
        password: form.password,
        grade: form.grade,
        subjects,
      });
      setSuccess(true);
      setTimeout(() => {
        initializeUserStore(subjects);
        login(user);
        toast.success("Account created!");
        navigate("/dashboard");
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
      setShake(true);
      setTimeout(() => setShake(false), 400);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start your smarter study journey today.">
      {success ? (
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-10">
          <div className="h-20 w-20 mx-auto rounded-full bg-success/10 grid place-items-center">
            <Check className="h-10 w-10 text-success" strokeWidth={3} />
          </div>
          <p className="font-display text-xl font-semibold mt-4">Welcome aboard!</p>
          <p className="text-muted-foreground text-sm mt-1">Setting up your dashboard…</p>
        </motion.div>
      ) : (
      <form onSubmit={submit} className={`space-y-4 ${shake ? "animate-shake" : ""}`}>
        <div className="grid grid-cols-2 gap-3">
          <Button type="button" variant="outline" className="h-11">Google</Button>
          <Button type="button" variant="outline" className="h-11"><Github className="h-4 w-4 mr-2" /> GitHub</Button>
        </div>
        <div className="space-y-2">
          <Label>Full Name</Label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11" placeholder="Aarav Sharma" />
        </div>
        <div className="space-y-2">
          <Label>Email</Label>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-11" placeholder="you@example.com" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Password</Label>
            <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label>Confirm</Label>
            <Input type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} className="h-11" />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Grade / Level</Label>
          <Select value={form.grade} onValueChange={(v) => setForm({ ...form, grade: v })}>
            <SelectTrigger className="h-11"><SelectValue placeholder="Select your level" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="class_9_12">Class 9–12</SelectItem>
              <SelectItem value="ug">Undergraduate (UG)</SelectItem>
              <SelectItem value="pg">Postgraduate (PG)</SelectItem>
              <SelectItem value="self">Self-learner</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Primary Subjects</Label>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((s) => {
              const on = subjects.includes(s.id);
              return (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => toggle(s.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    on ? "bg-gradient-brand text-primary-foreground border-transparent" : "border-border hover:border-primary"
                  }`}
                >
                  {on && <Check className="inline h-3 w-3 mr-1" />}
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>
        {error && (
          <p className="text-sm text-danger flex items-center gap-1.5"><X className="h-4 w-4" />{error}</p>
        )}
        <Button type="submit" disabled={loading} className="w-full h-11 bg-gradient-brand hover:opacity-90 font-semibold">
          {loading ? "Creating account..." : "Create Account"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="text-primary font-medium hover:underline">Sign in</Link>
        </p>
      </form>
      )}
    </AuthLayout>
  );
};

export default Register;