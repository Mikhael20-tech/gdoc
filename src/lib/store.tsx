"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { INITIAL_STATE } from "./mock-data";
import {
  AppState,
  Assignment,
  Course,
  Language,
  ThemeMode,
  User,
} from "./types";

const STORAGE_KEY = "academiaflow_state_v1";

interface ToastMessage {
  id: string;
  text: string;
}

interface AppContextValue {
  state: AppState;
  currentUser: User;
  toast: ToastMessage | null;
  showToast: (text: string) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  switchUser: (userId: string) => void;
  joinCourse: (joinCode: string) => { ok: boolean; error?: string; course?: Course };
  createCourse: (input: { title: string; code: string; section: string }) => Course;
  createAssignment: (input: Omit<Assignment, "id" | "groupCount">) => Assignment;
  handoverBaton: (input: {
    subtaskId: string;
    toMemberId: string;
    note: string;
    evidenceUrl?: string;
    evidenceLabel?: string;
  }) => void;
  acceptHandover: (handoverId: string) => void;
  returnHandover: (handoverId: string, reason: string) => void;
  markSubtaskDone: (subtaskId: string) => void;
  remindMember: (targetName: string, context: string) => void;
  submitInactiveReport: (input: {
    groupId: string;
    targetMemberName: string;
    reason: string;
  }) => void;
  resolveReport: (reportId: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [themeTransition, setThemeTransition] = useState<{
    id: number;
    to: ThemeMode;
  } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AppState;
        if (parsed && parsed.users && parsed.courses) {
          setState(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state, hydrated]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [state.theme]);

  const showToast = (text: string) => {
    const id = String(Date.now());
    setToast({ id, text });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  };

  const currentUser =
    state.users.find((u) => u.id === state.currentUserId) ?? state.users[0];

  const applyThemeWithTransition = (nextTheme: ThemeMode) => {
    const root = document.documentElement;
    const modeClass = nextTheme === "light" ? "theme-sunrise" : "theme-sunset";
    const id = Date.now();
    setThemeTransition({ id, to: nextTheme });
    window.setTimeout(() => {
      setThemeTransition((prev) => (prev?.id === id ? null : prev));
    }, 1080);

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };

    if (!prefersReduced && typeof docWithVT.startViewTransition === "function") {
      root.classList.add(modeClass);
      const vt = docWithVT.startViewTransition(() => {
        flushSync(() => {
          setState((prev) => ({ ...prev, theme: nextTheme }));
        });
        if (nextTheme === "dark") {
          root.classList.add("dark");
        } else {
          root.classList.remove("dark");
        }
      });
      vt.finished.finally(() => {
        root.classList.remove(modeClass);
      });
      return;
    }

    root.classList.add("theme-transitioning");
    requestAnimationFrame(() => {
      setState((prev) => ({ ...prev, theme: nextTheme }));
    });
    window.setTimeout(() => {
      root.classList.remove("theme-transitioning");
    }, 750);
  };

  const setTheme = (theme: ThemeMode) => {
    if (theme === state.theme) return;
    applyThemeWithTransition(theme);
  };

  const toggleTheme = () => {
    const nextTheme: ThemeMode = state.theme === "dark" ? "light" : "dark";
    applyThemeWithTransition(nextTheme);
  };

  const setLang = (lang: Language) => {
    setState((prev) => ({ ...prev, lang }));
  };

  const toggleLang = () => {
    setState((prev) => ({
      ...prev,
      lang: prev.lang === "EN" ? "ID" : "EN",
    }));
  };

  const switchUser = (userId: string) => {
    const user = state.users.find((u) => u.id === userId);
    if (!user) return;
    setState((prev) => ({ ...prev, currentUserId: userId }));
    showToast(`Switched active user to ${user.name}`);
  };

  const joinCourse = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      return { ok: false, error: "Enter a 6-character course code." };
    }
    const found = state.courses.find(
      (c) => c.joinCode.toUpperCase() === code || c.code.toUpperCase() === code
    );
    if (!found) {
      return {
        ok: false,
        error: `No course found with code "${code}". Try DB24X7 or SE26K9.`,
      };
    }
    if (found.enrolledStudentIds.includes(currentUser.id)) {
      return { ok: true, course: found };
    }
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === found.id
          ? {
              ...c,
              studentCount: c.studentCount + 1,
              enrolledStudentIds: [...c.enrolledStudentIds, currentUser.id],
            }
          : c
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: "g-orion",
          groupName: found.code,
          actorName: currentUser.name,
          action: "joined course",
          target: `${found.title} (${found.code})`,
          timestamp: "Just now",
          type: "course",
        },
        ...prev.activities,
      ],
    }));
    showToast(`Joined ${found.title} (${found.code})`);
    return { ok: true, course: found };
  };

  const createCourse = (input: {
    title: string;
    code: string;
    section: string;
  }) => {
    const joinCode =
      input.code.replace(/[^A-Z0-9]/gi, "").slice(0, 2).toUpperCase() +
      Math.random().toString(36).substring(2, 6).toUpperCase();
    const newCourse: Course = {
      id: `c-${Date.now()}`,
      title: input.title.trim(),
      code: input.code.trim().toUpperCase(),
      section: input.section.trim().toUpperCase() || "TI-08-01",
      joinCode,
      lecturerId: currentUser.id,
      lecturerName: currentUser.name,
      studentCount: 0,
      groupCount: 0,
      enrolledStudentIds: [],
    };
    setState((prev) => ({
      ...prev,
      courses: [newCourse, ...prev.courses],
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: "course",
          groupName: newCourse.code,
          actorName: currentUser.name,
          action: "created course",
          target: `${newCourse.title} · Join code ${joinCode}`,
          timestamp: "Just now",
          type: "course",
        },
        ...prev.activities,
      ],
    }));
    showToast(`Created ${newCourse.code} · Join code ${joinCode}`);
    return newCourse;
  };

  const createAssignment = (input: Omit<Assignment, "id" | "groupCount">) => {
    const newAssignment: Assignment = {
      ...input,
      id: `a-${Date.now()}`,
      groupCount: 4,
    };
    setState((prev) => ({
      ...prev,
      assignments: [newAssignment, ...prev.assignments],
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: "g-orion",
          groupName: input.courseCode,
          actorName: currentUser.name,
          action: "published assignment",
          target: input.title,
          timestamp: "Just now",
          type: "course",
        },
        ...prev.activities,
      ],
    }));
    showToast(`Published "${newAssignment.title}"`);
    return newAssignment;
  };

  const handoverBaton = (input: {
    subtaskId: string;
    toMemberId: string;
    note: string;
    evidenceUrl?: string;
    evidenceLabel?: string;
  }) => {
    const subtask = state.subtasks.find((s) => s.id === input.subtaskId);
    const recipient = state.users.find((u) => u.id === input.toMemberId);
    if (!subtask || !recipient) return;
    if (subtask.status === "done" || subtask.status === "handover_pending") return;

    const group = state.groups.find((g) => g.id === subtask.groupId);
    const groupName = group?.name ?? "Team Orion";
    const courseCode = group?.courseCode ?? "IF2240";
    const newHandoverId = `ho-${Date.now()}`;

    setState((prev) => ({
      ...prev,
      subtasks: prev.subtasks.map((s) =>
        s.id === input.subtaskId
          ? {
              ...s,
              status: "handover_pending",
              pendingToId: recipient.id,
              pendingToName: recipient.name,
              handoverNote: input.note,
              evidenceUrl: input.evidenceUrl || s.evidenceUrl,
              evidenceLabel: input.evidenceLabel || s.evidenceLabel,
              updatedAt: "Just now",
            }
          : s
      ),
      handovers: [
        {
          id: newHandoverId,
          subtaskId: subtask.id,
          subtaskTitle: subtask.title,
          groupId: subtask.groupId,
          groupName,
          courseCode,
          fromId: currentUser.id,
          fromName: currentUser.name,
          toId: recipient.id,
          toName: recipient.name,
          note: input.note,
          evidenceUrl: input.evidenceUrl,
          evidenceLabel: input.evidenceLabel || "Attached evidence",
          sentAt: "Just now",
          status: "pending",
        },
        ...prev.handovers,
      ],
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: subtask.groupId,
          groupName,
          actorName: currentUser.name,
          action: "handed over",
          target: `${subtask.title} → ${recipient.name}`,
          timestamp: "Just now",
          type: "handover",
        },
        ...prev.activities,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: "Baton handed over",
          body: `${currentUser.name} sent "${subtask.title}" to ${recipient.name}.`,
          timestamp: "Just now",
          read: false,
          href: "/student/handovers",
        },
        ...prev.notifications,
      ],
    }));
    showToast(`Baton handed over to ${recipient.name}`);
  };

  const acceptHandover = (handoverId: string) => {
    const ho = state.handovers.find((h) => h.id === handoverId);
    if (!ho) return;
    setState((prev) => ({
      ...prev,
      handovers: prev.handovers.map((h) =>
        h.id === handoverId ? { ...h, status: "accepted" } : h
      ),
      subtasks: prev.subtasks.map((s) =>
        s.id === ho.subtaskId
          ? {
              ...s,
              status: "holding",
              holderId: ho.toId,
              holderName: ho.toName,
              pendingToId: undefined,
              pendingToName: undefined,
              updatedAt: "Accepted just now",
            }
          : s
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: ho.groupId,
          groupName: ho.groupName,
          actorName: ho.toName,
          action: "accepted baton",
          target: ho.subtaskTitle,
          timestamp: "Just now",
          type: "accept",
        },
        ...prev.activities,
      ],
    }));
    showToast(`Accepted baton for "${ho.subtaskTitle}"`);
  };

  const returnHandover = (handoverId: string, reason: string) => {
    const ho = state.handovers.find((h) => h.id === handoverId);
    if (!ho) return;
    setState((prev) => ({
      ...prev,
      handovers: prev.handovers.map((h) =>
        h.id === handoverId
          ? { ...h, status: "returned", returnReason: reason }
          : h
      ),
      subtasks: prev.subtasks.map((s) =>
        s.id === ho.subtaskId
          ? {
              ...s,
              status: "returned",
              pendingToId: undefined,
              pendingToName: undefined,
              handoverNote: reason,
              updatedAt: "Returned just now",
            }
          : s
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: ho.groupId,
          groupName: ho.groupName,
          actorName: ho.toName,
          action: "returned baton",
          target: `${ho.subtaskTitle} (${reason})`,
          timestamp: "Just now",
          type: "return",
        },
        ...prev.activities,
      ],
    }));
    showToast(`Returned "${ho.subtaskTitle}" to ${ho.fromName}`);
  };

  const markSubtaskDone = (subtaskId: string) => {
    const st = state.subtasks.find((s) => s.id === subtaskId);
    if (!st) return;
    const group = state.groups.find((g) => g.id === st.groupId);
    const groupName = group?.name ?? "Team Orion";

    setState((prev) => {
      const nextSubtasks = prev.subtasks.map((s) =>
        s.id === subtaskId
          ? {
              ...s,
              status: "done" as const,
              pendingToId: undefined,
              pendingToName: undefined,
              updatedAt: "Completed just now",
            }
          : s
      );
      const groupSubtasks = nextSubtasks.filter((s) => s.groupId === st.groupId);
      const doneCount = groupSubtasks.filter((s) => s.status === "done").length;
      const nextPct =
        groupSubtasks.length > 0
          ? Math.round((doneCount / groupSubtasks.length) * 100)
          : group?.progressPct ?? 0;
      const hasOverdue = groupSubtasks.some((s) => s.status === "overdue");
      const hasReturned = groupSubtasks.some((s) => s.status === "returned");

      return {
        ...prev,
        subtasks: nextSubtasks,
        groups: prev.groups.map((g) =>
          g.id === st.groupId
            ? {
                ...g,
                progressPct: nextPct,
                health: hasOverdue ? "overdue" : hasReturned ? "stalled" : "on_track",
                issueSummary:
                  !hasOverdue && !hasReturned ? undefined : g.issueSummary,
              }
            : g
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            groupId: st.groupId,
            groupName,
            actorName: currentUser.name,
            action: "completed",
            target: st.title,
            timestamp: "Just now",
            type: "accept",
          },
          ...prev.activities,
        ],
      };
    });
    showToast(`Marked "${st.title}" as done`);
  };

  const remindMember = (targetName: string, context: string) => {
    setState((prev) => ({
      ...prev,
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: "g-orion",
          groupName: "Team Orion",
          actorName: currentUser.name,
          action: "sent reminder to",
          target: `${targetName} (${context})`,
          timestamp: "Just now",
          type: "remind",
        },
        ...prev.activities,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: "Reminder sent",
          body: `Sent gentle nudge to ${targetName} regarding ${context}.`,
          timestamp: "Just now",
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    showToast(`Reminder sent to ${targetName}`);
  };

  const submitInactiveReport = (input: {
    groupId: string;
    targetMemberName: string;
    reason: string;
  }) => {
    const group = state.groups.find((g) => g.id === input.groupId);
    const course = state.courses.find((c) => c.id === group?.courseId);
    const lecturerName = course?.lecturerName ?? "the course lecturer";
    setState((prev) => ({
      ...prev,
      reports: [
        {
          id: `rep-${Date.now()}`,
          groupId: input.groupId,
          groupName: group?.name ?? "Team Orion",
          courseCode: group?.courseCode ?? "IF2240",
          reporterName: currentUser.name,
          targetMemberName: input.targetMemberName,
          reason: input.reason,
          createdAt: "Just now",
          status: "open",
        },
        ...prev.reports,
      ],
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: input.groupId,
          groupName: group?.name ?? "Team Orion",
          actorName: currentUser.name,
          action: "reported inactivity",
          target: input.targetMemberName,
          timestamp: "Just now",
          type: "report",
        },
        ...prev.activities,
      ],
    }));
    showToast(`Report submitted to ${lecturerName}`);
  };

  const resolveReport = (reportId: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId ? { ...r, status: "resolved" } : r
      ),
    }));
    showToast("Report marked as resolved");
  };

  const markNotificationRead = (notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    showToast("Demo data reset to initial state");
  };

  return (
    <AppContext.Provider
      value={{
        state,
        currentUser,
        toast,
        showToast,
        setTheme,
        toggleTheme,
        setLang,
        toggleLang,
        switchUser,
        joinCourse,
        createCourse,
        createAssignment,
        handoverBaton,
        acceptHandover,
        returnHandover,
        markSubtaskDone,
        remindMember,
        submitInactiveReport,
        resolveReport,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
      {themeTransition && (
        <div
          key={themeTransition.id}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[100] overflow-hidden animate-sunrise-horizon"
        >
          {/* Horizon Glow */}
          <div
            className="absolute inset-x-0 bottom-0 h-[42vh]"
            style={{
              background:
                themeTransition.to === "light"
                  ? "radial-gradient(ellipse 80% 70% at 50% 100%, rgba(251, 191, 36, 0.34), rgba(232, 163, 61, 0.14) 55%, transparent 80%)"
                  : "radial-gradient(ellipse 80% 70% at 50% 100%, rgba(232, 163, 61, 0.24), rgba(99, 102, 241, 0.18) 55%, transparent 82%)",
            }}
          />
          {/* Rising Sun / Setting Sun Disc */}
          <div
            className={`absolute bottom-6 left-1/2 w-28 h-28 rounded-full blur-md ${
              themeTransition.to === "light" ? "animate-sun-rise" : "animate-sun-set"
            }`}
            style={{
              background:
                themeTransition.to === "light"
                  ? "radial-gradient(circle, rgba(254, 240, 138, 0.9) 0%, rgba(245, 158, 11, 0.55) 55%, transparent 75%)"
                  : "radial-gradient(circle, rgba(251, 146, 60, 0.75) 0%, rgba(139, 92, 246, 0.4) 55%, transparent 75%)",
            }}
          />
        </div>
      )}
      {toast && (
        <div
          role="status"
          className="animate-toast-slide fixed bottom-5 left-5 z-50 px-4 py-2.5 rounded-2xl border glass-elevated text-[13px] text-light-on-surface dark:text-dark-on-surface flex items-center gap-2.5"
        >
          <span className="w-2 h-2 rounded-full bg-baton-amber shrink-0 animate-baton-pulse" />
          <span className="font-medium">{toast.text}</span>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

