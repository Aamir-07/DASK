import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { exportUserDataPdf } from "@/lib/exportPdf";
import { sendDailyScheduleEmail, sendTipsRemindersEmail } from "@/lib/emailService";
import { apiUpdateProfile } from "@/lib/api";
import { Slider } from "@/components/ui/slider";
import { useAuth } from "@/store/auth";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useDataStore } from "@/store/data";
import { toast } from "sonner";
import { Camera } from "lucide-react";

import { useNavigate } from "react-router-dom";

const Card = ({ children }: any) => (
  <div className="bg-card border border-border rounded-2xl p-6 shadow-card space-y-5">{children}</div>
);

type NotificationPrefs = {
  tipsRemindersEmailDate: string;
  tipsRemindersEmailTime: string;
  weeklyReportEnabled: boolean;
  dailyScheduleDate: string;
  dailyScheduleTime: string;
};

const normalizeNotifications = (raw: Record<string, unknown>): NotificationPrefs => ({
  tipsRemindersEmailDate:
    (raw.tipsRemindersEmailDate as string) ?? new Date().toISOString().slice(0, 10),
  tipsRemindersEmailTime: (raw.tipsRemindersEmailTime as string) ?? "09:00",
  weeklyReportEnabled: (raw.weeklyReportEnabled as boolean) ?? (raw.weeklyReport as boolean) ?? false,
  dailyScheduleDate: (raw.dailyScheduleDate as string) ?? new Date().toISOString().slice(0, 10),
  dailyScheduleTime: (raw.dailyScheduleTime as string) ?? (raw.emailPushTime as string) ?? "08:00",
});

const Settings = () => {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [grade, setGrade] = useState(user?.grade ?? "undergrad");
  
  const { subjects, addSubject, deleteSubject, preferences, updatePreferences, resetData } = useDataStore();
  const [hours, setHours] = useState([preferences.goal]);
  const [duration, setDuration] = useState([preferences.duration]);
  const [notifs, setNotifs] = useState<NotificationPrefs>(
    normalizeNotifications(preferences.notifications as unknown as Record<string, unknown>)
  );
  
  const [newSubName, setNewSubName] = useState("");
  const [newSubColor, setNewSubColor] = useState("#8b5cf6");
  const [sendingTips, setSendingTips] = useState(false);
  const [sendingSchedule, setSendingSchedule] = useState(false);
  
  const initials = (name || "U").split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();


  const handleExport = () => {
    exportUserDataPdf();
    toast.success("Export ready", { description: "Your study data has been downloaded as a PDF." });
  };

  const triggerTipsRemindersEmail = async () => {
    if (!email) {
      toast.error("Email required", { description: "Add your email in Profile and save first." });
      return;
    }
    save("Notifications saved");
    setSendingTips(true);
    try {
      await sendTipsRemindersEmail();
      toast.success("Email sent", {
        description: `AI tips and study reminders sent to ${email}.`,
      });
    } catch (error) {
      toast.error("Email failed", {
        description: error instanceof Error ? error.message : "Could not send email.",
      });
    } finally {
      setSendingTips(false);
    }
  };

  const triggerDailyScheduleEmail = async () => {
    if (!email) {
      toast.error("Email required", { description: "Add your email in Profile and save first." });
      return;
    }
    save("Notifications saved");
    setSendingSchedule(true);
    try {
      await sendDailyScheduleEmail(notifs.dailyScheduleDate);
      toast.success("Daily schedule sent", {
        description: `Your schedule for ${notifs.dailyScheduleDate} sent to ${email}.`,
      });
    } catch (error) {
      toast.error("Email failed", {
        description: error instanceof Error ? error.message : "Could not send schedule email.",
      });
    } finally {
      setSendingSchedule(false);
    }
  };

  const save = async (msg = "Saved!") => {
    updatePreferences({ duration: duration[0], goal: hours[0], notifications: notifs });
    if (user) {
      try {
        const updated = await apiUpdateProfile({ name, email, grade });
        login(updated);
      } catch (error) {
        toast.error("Profile save failed", {
          description: error instanceof Error ? error.message : "Could not update profile in database.",
        });
        return;
      }
    }
    toast.success(msg);
  };

  const handleAddSubject = () => {
    if (!newSubName) return;
    addSubject({
      id: `sub_${Date.now()}`,
      name: newSubName,
      color: newSubColor,
      soft: `${newSubColor}20`
    });
    setNewSubName("");
  };

  const handleDeleteAccount = () => {
    resetData();
    logout();
    navigate("/login");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage your profile and preferences.</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList className="grid grid-cols-4 w-full md:w-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="prefs">Preferences</TabsTrigger>
          <TabsTrigger value="notifs">Notifications</TabsTrigger>
          <TabsTrigger value="account">Account</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6">
          <Card>
            <div className="flex items-center gap-4">
              <div className="relative h-20 w-20 rounded-full bg-gradient-brand grid place-items-center text-white font-display text-2xl font-bold ring-4 ring-background">
                {initials}
                <button className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-card border border-border grid place-items-center hover:bg-muted">
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>
              <div>
                <p className="font-display font-semibold">{name}</p>
                <p className="text-xs text-muted-foreground">{email}</p>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Full Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="space-y-2"><Label>Email</Label><Input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="space-y-2"><Label>Grade Level</Label><Input value={grade} onChange={(e) => setGrade(e.target.value)} /></div>
            </div>
            <div className="space-y-2">
              <Label>Subjects</Label>
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => (
                  <span key={s.id} className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium" style={{ background: s.soft, color: s.color }}>
                    {s.name}
                    <button onClick={() => deleteSubject(s.id)} className="hover:opacity-70 ml-1 text-sm leading-none">&times;</button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2 mt-3">
                <Input placeholder="New subject name" value={newSubName} onChange={e => setNewSubName(e.target.value)} className="h-9" />
                <Input type="color" value={newSubColor} onChange={e => setNewSubColor(e.target.value)} className="w-16 p-1 h-9 cursor-pointer" />
                <Button onClick={handleAddSubject} size="sm">Add</Button>
              </div>
            </div>
            <Button onClick={() => save("Profile updated")} className="bg-gradient-brand">Save Profile</Button>
          </Card>
        </TabsContent>

        <TabsContent value="prefs" className="mt-6">
          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Theme</p>
                <p className="text-xs text-muted-foreground">Switch between light and dark</p>
              </div>
              <ThemeToggle />
            </div>
            <div className="space-y-2">
              <Label>Default Session Duration: {duration[0]} min</Label>
              <Slider value={duration} min={15} max={90} step={5} onValueChange={setDuration} />
            </div>
            <div className="space-y-2">
              <Label>Daily Study Goal: {hours[0]}h</Label>
              <Slider value={hours} min={1} max={10} step={0.5} onValueChange={setHours} />
            </div>
            <Button onClick={() => save("Preferences saved")} className="bg-gradient-brand">Save Preferences</Button>
          </Card>
        </TabsContent>

        <TabsContent value="notifs" className="mt-6">
          <Card>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-2 border-b border-border">
              <div>
                <p className="font-medium text-sm">AI Tips & Study Reminders Email</p>
                <p className="text-xs text-muted-foreground">Send an email with personalised AI tips and study reminders</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  className="w-36 h-9 text-sm"
                  value={notifs.tipsRemindersEmailDate}
                  onChange={(e) => setNotifs({ ...notifs, tipsRemindersEmailDate: e.target.value })}
                />
                <Input
                  type="time"
                  className="w-28 h-9 text-sm"
                  value={notifs.tipsRemindersEmailTime}
                  onChange={(e) => setNotifs({ ...notifs, tipsRemindersEmailTime: e.target.value })}
                />
                <Button onClick={triggerTipsRemindersEmail} disabled={sendingTips} className="bg-gradient-brand h-9">
                  {sendingTips ? "Sending..." : "Send Email"}
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between py-4 border-b border-border">
              <div>
                <p className="font-medium text-sm">Weekly Report</p>
                <p className="text-xs text-muted-foreground">Receive a PDF summary every Sunday</p>
              </div>
              <Switch
                checked={notifs.weeklyReportEnabled}
                onCheckedChange={(c) => setNotifs({ ...notifs, weeklyReportEnabled: c })}
              />
            </div>

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 py-2">
              <div>
                <p className="font-medium text-sm">Daily Schedule Email</p>
                <p className="text-xs text-muted-foreground">Send your daily study schedule via email</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  className="w-36 h-9 text-sm"
                  value={notifs.dailyScheduleDate}
                  onChange={(e) => setNotifs({ ...notifs, dailyScheduleDate: e.target.value })}
                />
                <Input
                  type="time"
                  className="w-28 h-9 text-sm"
                  value={notifs.dailyScheduleTime}
                  onChange={(e) => setNotifs({ ...notifs, dailyScheduleTime: e.target.value })}
                />
                <Button onClick={triggerDailyScheduleEmail} disabled={sendingSchedule} variant="outline" className="h-9">
                  {sendingSchedule ? "Sending..." : "Send Schedule"}
                </Button>
              </div>
            </div>

            <Button onClick={() => save("Notifications updated")} className="bg-gradient-brand mt-2">
              Save Notifications
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="account" className="mt-6">
          <Card>
            <div>
              <p className="font-medium">Export your data</p>
              <p className="text-xs text-muted-foreground mb-3">Download all your study data as a formatted PDF report.</p>
              <Button variant="outline" onClick={handleExport}>Request Export</Button>
            </div>
            <div className="border-t border-border pt-4">
              <p className="font-medium text-danger">Danger Zone</p>
              <p className="text-xs text-muted-foreground mb-3">Permanently delete your account and all data.</p>
              <Button variant="outline" onClick={handleDeleteAccount} className="border-danger/50 text-danger hover:bg-danger/10">Delete Account</Button>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Settings;