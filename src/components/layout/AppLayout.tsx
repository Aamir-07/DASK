import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { toast } from "sonner";
import { useDataStore } from "@/store/data";
import {
  getLocalDateString,
  getLocalTimeString,
  markEmailSent,
  sendDailyScheduleEmail,
  sendTipsRemindersEmail,
  sendWeeklyReportEmail,
  wasEmailSent,
} from "@/lib/emailService";

type LegacyNotifications = {
  tipsRemindersEmailDate?: string;
  tipsRemindersEmailTime?: string;
  weeklyReportEnabled?: boolean;
  dailyScheduleDate?: string;
  dailyScheduleTime?: string;
  emailPushTime?: string;
};

const getNotifications = (raw: LegacyNotifications) => ({
  tipsRemindersEmailDate: raw.tipsRemindersEmailDate ?? getLocalDateString(),
  tipsRemindersEmailTime: raw.tipsRemindersEmailTime ?? "09:00",
  weeklyReportEnabled: raw.weeklyReportEnabled ?? false,
  dailyScheduleDate: raw.dailyScheduleDate ?? getLocalDateString(),
  dailyScheduleTime: raw.dailyScheduleTime ?? raw.emailPushTime ?? "08:00",
});

export const AppLayout = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { preferences } = useDataStore();

  useEffect(() => {
    const checkScheduledEmails = async () => {
      const now = new Date();
      const dateStr = getLocalDateString(now);
      const timeStr = getLocalTimeString(now);
      const notifs = getNotifications(preferences.notifications as LegacyNotifications);

      const tipsKey = `tips_${notifs.tipsRemindersEmailDate}_${notifs.tipsRemindersEmailTime}`;
      if (
        notifs.tipsRemindersEmailDate === dateStr &&
        notifs.tipsRemindersEmailTime === timeStr &&
        !wasEmailSent(tipsKey)
      ) {
        try {
          await sendTipsRemindersEmail();
          markEmailSent(tipsKey);
          toast.success("Email sent", {
            description: "AI tips and study reminders have been emailed to you.",
          });
        } catch (error) {
          toast.error("Email failed", {
            description: error instanceof Error ? error.message : "Could not send email.",
          });
        }
      }

      const scheduleKey = `schedule_${notifs.dailyScheduleDate}_${notifs.dailyScheduleTime}`;
      if (
        notifs.dailyScheduleDate === dateStr &&
        notifs.dailyScheduleTime === timeStr &&
        !wasEmailSent(scheduleKey)
      ) {
        try {
          await sendDailyScheduleEmail(notifs.dailyScheduleDate);
          markEmailSent(scheduleKey);
          toast.success("Daily schedule sent", {
            description: "Your daily study schedule has been emailed to you.",
          });
        } catch (error) {
          toast.error("Email failed", {
            description: error instanceof Error ? error.message : "Could not send schedule email.",
          });
        }
      }

      const sundayKey = `weekly_${dateStr}`;
      if (
        notifs.weeklyReportEnabled &&
        now.getDay() === 0 &&
        timeStr === "09:00" &&
        !wasEmailSent(sundayKey)
      ) {
        try {
          await sendWeeklyReportEmail();
          markEmailSent(sundayKey);
          toast.success("Weekly report sent", {
            description: "Your Sunday PDF weekly report has been emailed to you.",
          });
        } catch (error) {
          toast.error("Weekly report failed", {
            description: error instanceof Error ? error.message : "Could not send weekly report.",
          });
        }
      }
    };

    checkScheduledEmails();
    const interval = setInterval(checkScheduledEmails, 15000);
    return () => clearInterval(interval);
  }, [preferences]);

  return (
    <div className="min-h-screen flex w-full bg-background">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Navbar onMenuClick={() => setOpen(true)} />
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="flex-1 p-4 md:p-6 lg:p-8"
          >
            <Outlet />
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
};
