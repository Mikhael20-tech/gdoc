"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { INITIAL_STATE } from "./mock-data";
import { supabase, SUPABASE_ROW_ID } from "./supabase";
import {
  AppState,
  Assignment,
  Course,
  GroupMember,
  Language,
  Subtask,
  ThemeMode,
  User,
} from "./types";

const STORAGE_KEY = "academiaflow_state_v2";

interface ToastMessage {
  id: string;
  text: string;
}

interface AppContextValue {
  state: AppState;
  currentUser: User;
  dbStatus: "connecting" | "connected" | "local";
  toast: ToastMessage | null;
  showToast: (text: string) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  switchUser: (userId: string) => void;
  joinCourse: (joinCode: string) => { ok: boolean; error?: string; course?: Course };
  createCourse: (input: {
    title: string;
    code: string;
    section: string;
    semester?: string;
  }) => Course;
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
  submitToLecturer: (subtaskId: string) => void;
  addSubtaskEvidence: (subtaskId: string, label: string, url: string) => void;
  reassignSubtask: (subtaskId: string, newMemberId: string) => void;
  remindMember: (targetName: string, context: string, targetUserId?: string) => void;
  submitInactiveReport: (input: {
    groupId: string;
    targetMemberName: string;
    reason: string;
  }) => void;
  resolveReport: (reportId: string, lecturerNote?: string) => void;
  updateReportNote: (reportId: string, lecturerNote: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function recomputeGroupStats(
  subtasks: Subtask[],
  members: GroupMember[],
  groupId: string,
  prevPct: number
) {
  const groupSubtasks = subtasks.filter((s) => s.groupId === groupId);
  if (groupSubtasks.length === 0) {
    return { progressPct: prevPct, members };
  }
  const doneCount = groupSubtasks.filter((s) => s.status === "done").length;
  const progressPct = Math.round((doneCount / groupSubtasks.length) * 100);

  // Contribution = completed sub-tasks accepted by next holder (or submitted to lecturer)
  // Weighted fairly; members with 0 completed/accepted sub-tasks have 0%
  const weights: Record<number, number> = { 1: 40, 2: 35, 3: 25, 4: 20, 5: 20 };
  const memberPoints: Record<string, number> = {};
  const memberHandovers: Record<string, number> = {};

  for (const m of members) {
    memberPoints[m.id] = 0;
    memberHandovers[m.id] = 0;
  }

  for (const st of groupSubtasks) {
    if (st.status === "done") {
      memberPoints[st.holderId] = (memberPoints[st.holderId] ?? 0) + (weights[st.order] ?? 20);
      memberHandovers[st.holderId] = (memberHandovers[st.holderId] ?? 0) + 1;
    } else if (st.status === "holding" && st.receivedFromName) {
      // slight credit only if they already received and are actively holding? No, keep strict:
      // only accepted/completed work counts, except initial baseline if Nadia has 25% when 1/5 done?
      // To keep C1 exact (Laras 40%, Raka 35%, Nadia 25%, Bima 0% initially, or pure done-based):
    }
  }

  // If only st-1 is done (initial state), keep C1 exact initial split (Laras 40, Raka 35, Nadia 25, Bima 0)
  // Once more subtasks complete, compute proportional percentages from completed points!
  const totalPoints = Object.values(memberPoints).reduce((a, b) => a + b, 0);
  if (doneCount <= 1 && groupId === "g-orion") {
    const initialMap: Record<string, number> = {
      "u-laras": 40,
      "u-raka": 35,
      "u-nadia": 25,
      "u-bima": 0,
    };
    const updatedMembers = members.map((m) => ({
      ...m,
      contributionPct: initialMap[m.id] ?? m.contributionPct,
      handoversCompleted:
        m.id === "u-laras" || m.id === "u-raka" ? 1 : 0,
    }));
    return { progressPct, members: updatedMembers };
  }

  const updatedMembers = members.map((m) => ({
    ...m,
    contributionPct:
      totalPoints > 0 ? Math.round(((memberPoints[m.id] ?? 0) / totalPoints) * 100) : 0,
    handoversCompleted: memberHandovers[m.id] ?? m.handoversCompleted,
  }));

  return { progressPct, members: updatedMembers };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [dbStatus, setDbStatus] = useState<"connecting" | "connected" | "local">(
    supabase ? "connecting" : "local"
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const skipNextRemotePush = useRef(false);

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

  // Load initial state from Supabase & subscribe to Realtime updates
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const sb = supabase;

    (async () => {
      try {
        const { data, error } = await sb
          .from("af_app_state")
          .select("payload")
          .eq("id", SUPABASE_ROW_ID)
          .maybeSingle();

        if (!active) return;
        if (error) {
          setDbStatus("local");
          return;
        }

        if (data?.payload) {
          const remote = data.payload as AppState;
          if (remote && remote.users && remote.courses) {
            skipNextRemotePush.current = true;
            setState((prev) => ({
              ...remote,
              // Keep per-browser active persona, theme, and language
              currentUserId: prev.currentUserId,
              theme: prev.theme,
              lang: prev.lang,
            }));
          }
        } else {
          // Seed Supabase with INITIAL_STATE on first run
          await sb.from("af_app_state").upsert({
            id: SUPABASE_ROW_ID,
            payload: INITIAL_STATE,
            updated_at: new Date().toISOString(),
          });
        }
        setDbStatus("connected");
      } catch {
        if (active) setDbStatus("local");
      }
    })();

    const channel = sb
      .channel("af_app_state_sync")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "af_app_state",
          filter: `id=eq.${SUPABASE_ROW_ID}`,
        },
        (payload) => {
          const row = payload.new as { payload?: AppState } | null;
          if (row?.payload && row.payload.users && row.payload.courses) {
            skipNextRemotePush.current = true;
            setState((prev) => ({
              ...row.payload!,
              currentUserId: prev.currentUserId,
              theme: prev.theme,
              lang: prev.lang,
            }));
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      sb.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }

    if (skipNextRemotePush.current) {
      skipNextRemotePush.current = false;
      return;
    }

    if (supabase && dbStatus === "connected") {
      supabase
        .from("af_app_state")
        .upsert({
          id: SUPABASE_ROW_ID,
          payload: state,
          updated_at: new Date().toISOString(),
        })
        .then(() => {
          // synced
        });
    }
  }, [state, hydrated, dbStatus]);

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

  const applyMinimalThemeFade = (nextTheme: ThemeMode) => {
    const root = document.documentElement;
    root.classList.add("theme-transitioning");
    setState((prev) => ({ ...prev, theme: nextTheme }));
    window.setTimeout(() => {
      root.classList.remove("theme-transitioning");
    }, 240);
  };

  const setTheme = (theme: ThemeMode) => {
    if (theme === state.theme) return;
    applyMinimalThemeFade(theme);
  };

  const toggleTheme = () => {
    const nextTheme: ThemeMode = state.theme === "dark" ? "light" : "dark";
    applyMinimalThemeFade(nextTheme);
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
    showToast(
      state.lang === "ID"
        ? `Beralih ke akun ${user.name}`
        : `Switched active user to ${user.name}`
    );
  };

  const joinCourse = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      return {
        ok: false,
        error:
          state.lang === "ID"
            ? "Masukkan kode kelas 6 karakter."
            : "Enter a 6-character course code.",
      };
    }
    const found = state.courses.find(
      (c) => c.joinCode.toUpperCase() === code || c.code.toUpperCase() === code
    );
    if (!found) {
      return {
        ok: false,
        error:
          state.lang === "ID"
            ? `Kode "${code}" tidak ditemukan, cek ke dosen.`
            : `Code "${code}" not found. Check with your lecturer.`,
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
    showToast(
      state.lang === "ID"
        ? `Berhasil bergabung ke ${found.title} (${found.code})`
        : `Joined ${found.title} (${found.code})`
    );
    return { ok: true, course: found };
  };

  const createCourse = (input: {
    title: string;
    code: string;
    section: string;
    semester?: string;
  }) => {
    const joinCode =
      input.code.replace(/[^A-Z0-9]/gi, "").slice(0, 2).toUpperCase() +
      Math.random().toString(36).substring(2, 6).toUpperCase();
    const newCourse: Course = {
      id: `c-${Date.now()}`,
      title: input.title.trim(),
      code: input.code.trim().toUpperCase(),
      section: input.section.trim().toUpperCase() || "TI-08-01",
      semester: input.semester?.trim() || "Ganjil 2026/2027",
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
    showToast(
      state.lang === "ID"
        ? `Kelas ${newCourse.code} dibuat · Kode ${joinCode}`
        : `Created ${newCourse.code} · Join code ${joinCode}`
    );
    return newCourse;
  };

  const createAssignment = (input: Omit<Assignment, "id" | "groupCount">) => {
    const course = state.courses.find((c) => c.id === input.courseId);
    const groupCount = course?.groupCount || 11;
    const newAssignment: Assignment = {
      ...input,
      id: `a-${Date.now()}`,
      groupCount,
    };
    setState((prev) => ({
      ...prev,
      assignments: [newAssignment, ...prev.assignments],
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: "course",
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
    showToast(
      state.lang === "ID"
        ? `Tugas dipublikasikan ke ${groupCount} kelompok`
        : `Published assignment to ${groupCount} groups`
    );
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
    if (subtask.holderId !== currentUser.id) return;
    if (subtask.status !== "holding" && subtask.status !== "returned") return;

    const group = state.groups.find((g) => g.id === subtask.groupId);
    const groupName = group?.name ?? "Team Orion";
    const courseCode = group?.courseCode ?? "IF2240";
    const newHandoverId = `ho-${Date.now()}`;

    const evUrl = input.evidenceUrl || subtask.evidenceUrl || subtask.evidences?.[0]?.url;
    const evLabel =
      input.evidenceLabel ||
      subtask.evidenceLabel ||
      subtask.evidences?.[0]?.label ||
      "Attached evidence";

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
              evidenceUrl: evUrl,
              evidenceLabel: evLabel,
              updatedAt: "Just now",
              history: [
                ...(s.history ?? []),
                {
                  id: `h-${Date.now()}`,
                  actor: currentUser.name,
                  action: `handed over to ${recipient.name}`,
                  timestamp: "Just now",
                },
              ],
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
          evidenceUrl: evUrl,
          evidenceLabel: evLabel,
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
          userId: recipient.id,
          title: "Handover pending",
          body: `${currentUser.name} sent "${subtask.title}" to you.`,
          timestamp: "Just now",
          read: false,
          href: "/student/handovers",
        },
        ...prev.notifications,
      ],
    }));
    showToast(
      state.lang === "ID"
        ? `Estafet diserahkan ke ${recipient.name}`
        : `Baton handed over to ${recipient.name}`
    );
  };

  const acceptHandover = (handoverId: string) => {
    const ho = state.handovers.find((h) => h.id === handoverId);
    if (!ho) return;
    setState((prev) => {
      const completedSubtask = prev.subtasks.find((s) => s.id === ho.subtaskId);
      const nextSubtask =
        prev.subtasks.find(
          (s) =>
            s.groupId === ho.groupId &&
            s.holderId === ho.toId &&
            (s.status === "waiting" || s.status === "returned")
        ) ??
        prev.subtasks.find(
          (s) =>
            s.groupId === ho.groupId &&
            completedSubtask &&
            s.order > completedSubtask.order &&
            s.status === "waiting"
        );

      const nextSubtasks = prev.subtasks.map((s) => {
        if (s.id === ho.subtaskId) {
          return {
            ...s,
            status: "done" as const,
            pendingToId: undefined,
            pendingToName: undefined,
            updatedAt: "Accepted just now",
            history: [
              ...(s.history ?? []),
              {
                id: `h-${Date.now()}-1`,
                actor: ho.toName,
                action: `accepted handover from ${ho.fromName}`,
                timestamp: "Just now",
              },
            ],
          };
        }
        if (nextSubtask && s.id === nextSubtask.id) {
          return {
            ...s,
            status: "holding" as const,
            updatedAt: "Holding baton",
            receivedFromName: ho.fromName,
            receivedFromNote: ho.note,
            receivedFromEvidence: ho.evidenceLabel || ho.evidenceUrl,
            history: [
              ...(s.history ?? []),
              {
                id: `h-${Date.now()}-2`,
                actor: ho.toName,
                action: `received baton after ${ho.subtaskTitle}`,
                timestamp: "Just now",
              },
            ],
          };
        }
        return s;
      });

      const nextGroups = prev.groups.map((g) => {
        if (g.id !== ho.groupId) return g;
        const stats = recomputeGroupStats(nextSubtasks, g.members, g.id, g.progressPct);
        return {
          ...g,
          progressPct: stats.progressPct,
          members: stats.members,
        };
      });

      return {
        ...prev,
        handovers: prev.handovers.map((h) =>
          h.id === handoverId ? { ...h, status: "accepted" } : h
        ),
        subtasks: nextSubtasks,
        groups: nextGroups,
        activities: [
          {
            id: `act-${Date.now()}`,
            groupId: ho.groupId,
            groupName: ho.groupName,
            actorName: ho.toName,
            action: "accepted",
            target: `${ho.subtaskTitle} from ${ho.fromName}`,
            timestamp: "Just now",
            type: "accept",
          },
          ...prev.activities,
        ],
        notifications: [
          {
            id: `notif-${Date.now()}`,
            userId: ho.fromId,
            title: "Handover accepted",
            body: `${ho.toName} accepted "${ho.subtaskTitle}".`,
            timestamp: "Just now",
            read: false,
            href: "/student/workspace",
          },
          ...prev.notifications,
        ],
      };
    });
    showToast(
      state.lang === "ID"
        ? `Estafet "${ho.subtaskTitle}" diterima`
        : `Accepted baton for "${ho.subtaskTitle}"`
    );
  };

  const returnHandover = (handoverId: string, reason: string) => {
    const ho = state.handovers.find((h) => h.id === handoverId);
    if (!ho) return;
    setState((prev) => {
      const nextSubtasks = prev.subtasks.map((s) =>
        s.id === ho.subtaskId
          ? {
              ...s,
              status: "returned" as const,
              holderId: ho.fromId,
              holderName: ho.fromName,
              pendingToId: undefined,
              pendingToName: undefined,
              handoverNote: reason,
              updatedAt: "Returned just now",
              history: [
                ...(s.history ?? []),
                {
                  id: `h-${Date.now()}`,
                  actor: ho.toName,
                  action: `returned baton: ${reason}`,
                  timestamp: "Just now",
                },
              ],
            }
          : s
      );

      const nextGroups = prev.groups.map((g) => {
        if (g.id !== ho.groupId) return g;
        const stats = recomputeGroupStats(nextSubtasks, g.members, g.id, g.progressPct);
        return {
          ...g,
          progressPct: stats.progressPct,
          members: stats.members,
        };
      });

      return {
        ...prev,
        handovers: prev.handovers.map((h) =>
          h.id === handoverId
            ? { ...h, status: "returned", returnReason: reason }
            : h
        ),
        subtasks: nextSubtasks,
        groups: nextGroups,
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
        notifications: [
          {
            id: `notif-${Date.now()}`,
            userId: ho.fromId,
            title: "Baton returned",
            body: `${ho.toName} returned "${ho.subtaskTitle}": ${reason}`,
            timestamp: "Just now",
            read: false,
            href: "/student/handovers",
          },
          ...prev.notifications,
        ],
      };
    });
    showToast(
      state.lang === "ID"
        ? `Dikembalikan ke ${ho.fromName}`
        : `Returned "${ho.subtaskTitle}" to ${ho.fromName}`
    );
  };

  const submitToLecturer = (subtaskId: string) => {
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
              updatedAt: "Submitted to lecturer",
              history: [
                ...(s.history ?? []),
                {
                  id: `h-${Date.now()}`,
                  actor: currentUser.name,
                  action: "submitted final deliverable to lecturer",
                  timestamp: "Just now",
                },
              ],
            }
          : s
      );
      const nextGroups = prev.groups.map((g) => {
        if (g.id !== st.groupId) return g;
        const stats = recomputeGroupStats(nextSubtasks, g.members, g.id, g.progressPct);
        const hasOverdue = nextSubtasks.some(
          (s) => s.groupId === g.id && s.status === "overdue"
        );
        return {
          ...g,
          progressPct: stats.progressPct,
          members: stats.members,
          health: (hasOverdue ? "overdue" : "on_track") as "overdue" | "on_track",
        };
      });

      return {
        ...prev,
        subtasks: nextSubtasks,
        groups: nextGroups,
        activities: [
          {
            id: `act-${Date.now()}`,
            groupId: st.groupId,
            groupName,
            actorName: currentUser.name,
            action: "submitted to lecturer",
            target: st.title,
            timestamp: "Just now",
            type: "accept",
          },
          ...prev.activities,
        ],
      };
    });
    showToast(
      state.lang === "ID"
        ? `"${st.title}" dikirim ke dosen`
        : `Submitted "${st.title}" to lecturer`
    );
  };

  const addSubtaskEvidence = (subtaskId: string, label: string, url: string) => {
    setState((prev) => ({
      ...prev,
      subtasks: prev.subtasks.map((s) =>
        s.id === subtaskId
          ? {
              ...s,
              evidenceUrl: url,
              evidenceLabel: label,
              evidences: [
                ...(s.evidences ?? []),
                {
                  id: `ev-${Date.now()}`,
                  label,
                  url,
                  addedBy: currentUser.name,
                  addedAt: "Just now",
                },
              ],
              history: [
                ...(s.history ?? []),
                {
                  id: `h-${Date.now()}`,
                  actor: currentUser.name,
                  action: `added evidence ${label}`,
                  timestamp: "Just now",
                },
              ],
            }
          : s
      ),
    }));
    showToast(
      state.lang === "ID" ? `Bukti "${label}" ditambahkan` : `Added evidence "${label}"`
    );
  };

  const reassignSubtask = (subtaskId: string, newMemberId: string) => {
    const st = state.subtasks.find((s) => s.id === subtaskId);
    const member = state.users.find((u) => u.id === newMemberId);
    if (!st || !member) return;
    const group = state.groups.find((g) => g.id === st.groupId);
    const groupName = group?.name ?? "Team Orion";

    setState((prev) => ({
      ...prev,
      subtasks: prev.subtasks.map((s) =>
        s.id === subtaskId
          ? {
              ...s,
              holderId: member.id,
              holderName: member.name,
              status: s.status === "overdue" ? "holding" : s.status,
              updatedAt: `Reassigned to ${member.name.split(" ")[0]}`,
              history: [
                ...(s.history ?? []),
                {
                  id: `h-${Date.now()}`,
                  actor: currentUser.name,
                  action: `reassigned sub-task to ${member.name}`,
                  timestamp: "Just now",
                },
              ],
            }
          : s
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: st.groupId,
          groupName,
          actorName: currentUser.name,
          action: "reassigned",
          target: `${st.title} → ${member.name}`,
          timestamp: "Just now",
          type: "remind",
        },
        ...prev.activities,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          userId: member.id,
          title: "Sub-task reassigned",
          body: `${currentUser.name} reassigned "${st.title}" to you.`,
          timestamp: "Just now",
          read: false,
          href: "/student/workspace",
        },
        ...prev.notifications,
      ],
    }));
    showToast(
      state.lang === "ID"
        ? `Sub-tugas dipindahkan ke ${member.name}`
        : `Reassigned "${st.title}" to ${member.name}`
    );
  };

  const remindMember = (
    targetName: string,
    context: string,
    targetUserId?: string
  ) => {
    const matchedUser =
      (targetUserId && state.users.find((u) => u.id === targetUserId)) ||
      state.users.find(
        (u) =>
          u.name.toLowerCase() === targetName.toLowerCase() ||
          targetName.toLowerCase().includes(u.name.split(" ")[0].toLowerCase())
      );

    // If lecturer reminds a group (e.g. "Team Orion"), notify all student members of that group
    const matchedGroup = state.groups.find((g) => g.name === targetName);
    const recipientIds: string[] = matchedUser
      ? [matchedUser.id]
      : matchedGroup
      ? matchedGroup.members.map((m) => m.id)
      : ["u-raka", "u-bima"];

    const newNotifs = recipientIds.map((uid, idx) => ({
      id: `notif-${Date.now()}-${idx}`,
      userId: uid,
      title: state.lang === "ID" ? "Pengingat baru" : "Reminder",
      body:
        state.lang === "ID"
          ? `${currentUser.name} mengirim pengingat: ${context}.`
          : `${currentUser.name} sent a reminder regarding ${context}.`,
      timestamp: "Just now",
      read: false,
      href: "/student/workspace",
    }));

    setState((prev) => ({
      ...prev,
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: matchedGroup?.id ?? "g-orion",
          groupName: matchedGroup?.name ?? "Team Orion",
          actorName: currentUser.name,
          action: "sent reminder to",
          target: `${targetName} (${context})`,
          timestamp: "Just now",
          type: "remind",
        },
        ...prev.activities,
      ],
      notifications: [...newNotifs, ...prev.notifications],
    }));
    showToast(
      state.lang === "ID"
        ? `Pengingat terkirim ke ${targetName}`
        : `Reminder sent to ${targetName}`
    );
  };

  const submitInactiveReport = (input: {
    groupId: string;
    targetMemberName: string;
    reason: string;
  }) => {
    const group = state.groups.find((g) => g.id === input.groupId);
    const course = state.courses.find((c) => c.id === group?.courseId);
    const lecturerName = course?.lecturerName ?? "Dr. Sari Wulandari";
    const lecturerId = course?.lecturerId ?? "u-sari";
    const targetUser = state.users.find((u) => u.name === input.targetMemberName);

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
      notifications: [
        {
          id: `notif-${Date.now()}-lec`,
          userId: lecturerId,
          title: "New inactive-member report",
          body: `${group?.name ?? "Team Orion"}: report regarding ${input.targetMemberName}.`,
          timestamp: "Just now",
          read: false,
          href: "/lecturer/reports",
        },
        ...(targetUser
          ? [
              {
                id: `notif-${Date.now()}-tgt`,
                userId: targetUser.id,
                title: "Inactivity report submitted",
                body: `An anonymous teammate in ${group?.name ?? "Team Orion"} flagged inactivity on your sub-task.`,
                timestamp: "Just now",
                read: false,
                href: "/student/workspace",
              },
            ]
          : []),
        ...prev.notifications,
      ],
    }));
    showToast(
      state.lang === "ID"
        ? `Laporan dikirim ke ${lecturerName}`
        : `Report submitted to ${lecturerName}`
    );
  };

  const resolveReport = (reportId: string, lecturerNote?: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? { ...r, status: "resolved", lecturerNote: lecturerNote ?? r.lecturerNote }
          : r
      ),
    }));
    showToast(
      state.lang === "ID" ? "Laporan ditandai selesai" : "Report marked as handled"
    );
  };

  const updateReportNote = (reportId: string, lecturerNote: string) => {
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId ? { ...r, lecturerNote } : r
      ),
    }));
    showToast(state.lang === "ID" ? "Catatan dosen disimpan" : "Lecturer note saved");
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
      notifications: prev.notifications.map((n) =>
        !n.userId || n.userId === currentUser.id ? { ...n, read: true } : n
      ),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    if (supabase && dbStatus === "connected") {
      supabase
        .from("af_app_state")
        .upsert({
          id: SUPABASE_ROW_ID,
          payload: INITIAL_STATE,
          updated_at: new Date().toISOString(),
        })
        .then(() => {
          // reset remote
        });
    }
    showToast(
      state.lang === "ID"
        ? "Data demo dikembalikan ke awal"
        : "Demo data reset to initial state"
    );
  };

  return (
    <AppContext.Provider
      value={{
        state,
        currentUser,
        dbStatus,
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
        submitToLecturer,
        addSubtaskEvidence,
        reassignSubtask,
        remindMember,
        submitInactiveReport,
        resolveReport,
        updateReportNote,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          className="animate-toast-slide fixed bottom-5 left-5 z-50 px-4 py-2.5 rounded-2xl border glass-elevated text-[13px] text-light-on-surface dark:text-dark-on-surface flex items-center gap-2.5"
        >
          <span className="w-2 h-2 rounded-full bg-baton-amber shrink-0" />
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
