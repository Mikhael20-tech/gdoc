"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { INITIAL_STATE } from "./mock-data";
import { supabase, SUPABASE_ROW_ID } from "./supabase";
import { computeContribution, formatDemoDateFromIso, formatNowClock } from "./utils";
import {
  AppState,
  Assignment,
  Course,
  Group,
  GroupMember,
  Language,
  ReportVerdict,
  Subtask,
  ThemeMode,
  User,
  UserRole,
} from "./types";

const DEMO_STORAGE_KEY = "af:demo";
const DEMO_VERSION_KEY = "af:demo:version";
const DEMO_VERSION = "7";
const PREFS_STORAGE_KEY = "af:prefs";

const GUEST_USER: User = {
  id: "",
  name: "Guest",
  initials: "GU",
  email: "",
  role: "student",
  institution: "Telkom University Surabaya",
};

interface ToastMessage {
  id: string;
  text: string;
}

interface AppContextValue {
  state: AppState;
  hydrated: boolean;
  isAuthenticated: boolean;
  currentUser: User;
  dbStatus: "connecting" | "connected" | "local";
  toast: ToastMessage | null;
  showToast: (text: string) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  switchUser: (userId: string) => void;
  joinCourse: (
    joinCode: string
  ) => Promise<{ ok: boolean; error?: string; course?: Course }>;
  createCourse: (input: {
    title: string;
    code: string;
    section: string;
    semester?: string;
  }) => Course;
  updateCourse: (
    courseId: string,
    updates: { title: string; code: string; section: string; semester?: string }
  ) => void;
  deleteCourse: (courseId: string) => void;
  createAssignment: (input: Omit<Assignment, "id" | "groupCount">) => Assignment;
  updateAssignment: (
    assignmentId: string,
    updates: { title: string; description: string; dueDate: string }
  ) => void;
  deleteAssignment: (assignmentId: string) => void;
  deleteGroup: (groupId: string) => void;
  removeStudentFromCourse: (courseId: string, studentId: string) => void;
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
  deleteSubtaskEvidence: (subtaskId: string, evidenceId: string) => void;
  reassignSubtask: (subtaskId: string, newMemberId: string, newDueDate?: string) => void;
  remindMember: (targetName: string, context: string, targetUserId?: string) => void;
  submitInactiveReport: (input: {
    groupId: string;
    targetMemberName: string;
    reason: string;
  }) => void;
  resolveReport: (
    reportId: string,
    lecturerNote?: string,
    verdict?: ReportVerdict
  ) => void;
  updateReportNote: (reportId: string, lecturerNote: string) => void;
  markReportsViewedByLecturer: () => void;
  recordReportAction: (
    reportId: string,
    actionEn: string,
    actionId: string
  ) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  submitThesisChapter: (input: {
    chapterId: string;
    draftUrl: string;
    draftLabel: string;
    studentNote: string;
  }) => void;
  approveThesisChapter: (chapterId: string, advisorNote?: string) => void;
  returnThesisChapter: (chapterId: string, advisorNote: string) => void;
  resetDemoData: () => void;
  consumeSuppressGuardToast: () => boolean;
  registerUser: (input: {
    name: string;
    email: string;
    role: UserRole;
    institution: string;
    studentId?: string;
    password?: string;
  }) => Promise<{ ok: boolean; error?: string; user?: User }>;
  signInWithEmail: (
    email: string,
    password?: string
  ) => Promise<{ ok: boolean; error?: string; user?: User }>;
  updateProfile: (updates: {
    name: string;
    email: string;
    institution: string;
    studentId?: string;
    password?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  deleteAccount: (userId: string) => Promise<boolean>;
  signOut: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function recomputeGroupStats(
  subtasks: Subtask[],
  members: GroupMember[],
  groupId: string,
  prevPct: number
) {
  const tempGroup: Group = {
    id: groupId,
    name: "",
    courseId: "",
    courseCode: "",
    assignmentId: "",
    assignmentTitle: "",
    members,
    progressPct: prevPct,
    health: "on_track",
  };
  const computed = computeContribution(tempGroup, subtasks);
  return {
    progressPct: computed.progressPct,
    members: computed.members.map((cm, idx) => ({
      ...members[idx],
      contributionPct: cm.contributionPct,
      handoversCompleted: cm.acceptedHandovers,
      avgHoldHours: cm.avgHoldHours ?? 0,
    })),
  };
}

const STAGE_TITLES = [
  "Research & Plan",
  "Core Implementation",
  "Integration & Testing",
  "Final Review & Submission",
];
const STAGE_ROLES = [
  "Lead & Planning",
  "Implementation",
  "Integration & QA",
  "Review & Docs",
];

function reconcileCourseGroups(base: AppState): { nextState: AppState; changed: boolean } {
  let changed = false;
  const groups = base.groups.map((g) => ({ ...g, members: [...g.members] }));
  const subtasks = [...base.subtasks];

  for (const assignment of base.assignments) {
    const course = base.courses.find((c) => c.id === assignment.courseId);
    if (!course) continue;
    const enrolledUsers = (course.enrolledStudentIds ?? [])
      .filter((id) => !(assignment.excludedStudentIds ?? []).includes(id))
      .map((id) => base.users.find((u) => u.id === id))
      .filter((u): u is User => Boolean(u));
    if (enrolledUsers.length === 0) continue;

    const assignmentGroups = groups.filter((g) => g.assignmentId === assignment.id);
    const assignedIds = new Set(
      assignmentGroups.flatMap((g) => g.members.map((m) => m.id))
    );
    const unassigned = enrolledUsers.filter((u) => !assignedIds.has(u.id));

    const dueIso = assignment.dueDate.slice(0, 10);
    const dueDisplay = /^\d{4}-\d{2}-\d{2}$/.test(dueIso)
      ? formatDemoDateFromIso(dueIso)
      : assignment.dueDate;

    for (const stu of unassigned) {
      changed = true;
      let targetGroup = groups.find(
        (g) => g.assignmentId === assignment.id && g.members.length < 4
      );
      if (!targetGroup) {
        const groupNum =
          groups.filter((g) => g.assignmentId === assignment.id).length + 1;
        targetGroup = {
          id: `g-${assignment.id}-${groupNum}`,
          name: `Group ${groupNum}`,
          courseId: course.id,
          courseCode: course.code,
          assignmentId: assignment.id,
          assignmentTitle: assignment.title,
          members: [],
          progressPct: 0,
          health: "on_track",
        };
        groups.push(targetGroup);
      }

      const memberIdx = targetGroup.members.length;
      targetGroup.members.push({
        id: stu.id,
        name: stu.name,
        initials: stu.initials,
        roleLabel: STAGE_ROLES[memberIdx % STAGE_ROLES.length],
        contributionPct: 0,
        handoversCompleted: 0,
        avgHoldHours: 0,
      });

      const groupSubtasks = subtasks.filter((s) => s.groupId === targetGroup!.id);
      if (!groupSubtasks.some((s) => s.holderId === stu.id)) {
        const order = groupSubtasks.length + 1;
        const hasActiveOrDone = groupSubtasks.some(
          (st) =>
            st.status === "holding" ||
            st.status === "handover_pending" ||
            st.status === "done" ||
            st.status === "returned"
        );
        subtasks.push({
          id: `st-${targetGroup.id}-${order}`,
          order,
          lane: "main",
          weight: 1,
          title: STAGE_TITLES[(order - 1) % STAGE_TITLES.length],
          description: assignment.description,
          groupId: targetGroup.id,
          holderId: stu.id,
          holderName: stu.name,
          status: hasActiveOrDone ? "waiting" : "holding",
          dueDate: dueDisplay,
          updatedAt: "Just now",
          evidences: [],
          history: [
            {
              id: `h-${targetGroup.id}-${order}`,
              actor: course.lecturerName,
              action: hasActiveOrDone
                ? "assigned relay stage"
                : "started relay baton",
              timestamp: "Just now",
            },
          ],
        });
      }
    }
  }

  const nextAssignments = base.assignments.map((a) => {
    const count = groups.filter((g) => g.assignmentId === a.id).length;
    if (a.groupCount !== count) changed = true;
    return a.groupCount === count ? a : { ...a, groupCount: count };
  });

  const nextCourses = base.courses.map((c) => {
    const count = groups.filter((g) => g.courseId === c.id).length;
    if (c.groupCount !== count) changed = true;
    return c.groupCount === count ? c : { ...c, groupCount: count };
  });

  if (!changed) return { nextState: base, changed: false };
  return {
    changed: true,
    nextState: {
      ...base,
      courses: nextCourses,
      assignments: nextAssignments,
      groups,
      subtasks,
    },
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [dbStatus, setDbStatus] = useState<"connecting" | "connected" | "local">(
    supabase ? "connecting" : "local"
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const skipNextRemotePush = useRef(false);
  const lastRemoteUpdatedAtRef = useRef<string>("");
  const suppressGuardToastRef = useRef(false);
  const lastReminderRef = useRef<Record<string, number>>({});

  const consumeSuppressGuardToast = () => {
    const val = suppressGuardToastRef.current;
    suppressGuardToastRef.current = false;
    return val;
  };

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const storedVersion = localStorage.getItem(DEMO_VERSION_KEY);
        if (storedVersion !== DEMO_VERSION) {
          localStorage.removeItem(DEMO_STORAGE_KEY);
          localStorage.setItem(DEMO_VERSION_KEY, DEMO_VERSION);
        }
        const rawDemo = storedVersion === DEMO_VERSION ? localStorage.getItem(DEMO_STORAGE_KEY) : null;
        const rawPrefs = localStorage.getItem(PREFS_STORAGE_KEY);
        const parsedDemo = rawDemo ? (JSON.parse(rawDemo) as Partial<AppState>) : null;
        const parsedPrefs = rawPrefs
          ? (JSON.parse(rawPrefs) as { theme?: ThemeMode; lang?: Language })
          : null;

        setState((prev) => ({
          ...prev,
          ...(parsedDemo && parsedDemo.users && parsedDemo.courses ? parsedDemo : {}),
          theme: parsedPrefs?.theme ?? prev.theme,
          lang: parsedPrefs?.lang ?? prev.lang,
        }));
      } catch {
        // ignore storage errors
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load initial state from Supabase & subscribe to Realtime updates
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const sb = supabase;

    const fetchRemote = async (initial = false) => {
      try {
        const { data, error } = await sb
          .from("af_app_state")
          .select("payload, updated_at")
          .eq("id", SUPABASE_ROW_ID)
          .maybeSingle();

        if (!active) return;
        if (error) {
          if (initial) setDbStatus("local");
          return;
        }

        if (data?.payload) {
          const remoteTs = (data as { updated_at?: string }).updated_at ?? "";
          if (!initial && remoteTs && remoteTs === lastRemoteUpdatedAtRef.current) {
            return;
          }
          if (remoteTs) lastRemoteUpdatedAtRef.current = remoteTs;
          const remote = data.payload as AppState;
          if (remote && remote.users && remote.courses) {
            const normalizedSubtasks = (remote.subtasks ?? []).map((s) =>
              s.id === "st-4" ? { ...s, lane: s.lane ?? ("parallel" as const) } : s
            );
            const reconciled = reconcileCourseGroups({
              ...remote,
              subtasks: normalizedSubtasks,
            });
            skipNextRemotePush.current = true;
            setState((prev) => ({
              ...reconciled.nextState,
              // Keep per-browser active persona, theme, and language
              currentUserId: prev.currentUserId,
              theme: prev.theme,
              lang: prev.lang,
            }));
            if (reconciled.changed) {
              const nextTs = new Date().toISOString();
              lastRemoteUpdatedAtRef.current = nextTs;
              await sb.from("af_app_state").upsert({
                id: SUPABASE_ROW_ID,
                payload: reconciled.nextState,
                updated_at: nextTs,
              });
            }
          }
        } else if (initial) {
          // Seed Supabase with INITIAL_STATE on first run
          const nextTs = new Date().toISOString();
          lastRemoteUpdatedAtRef.current = nextTs;
          await sb.from("af_app_state").upsert({
            id: SUPABASE_ROW_ID,
            payload: INITIAL_STATE,
            updated_at: nextTs,
          });
        }
        if (initial) setDbStatus("connected");
      } catch {
        if (initial && active) setDbStatus("local");
      }
    };

    void fetchRemote(true);

    const onFocusOrVisible = () => {
      if (typeof document !== "undefined" && !document.hidden) {
        void fetchRemote(false);
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    const pollId = window.setInterval(() => {
      if (typeof document !== "undefined" && !document.hidden) {
        void fetchRemote(false);
      }
    }, 4000);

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
          const row = payload.new as { payload?: AppState; updated_at?: string } | null;
          if (row?.payload && row.payload.users && row.payload.courses) {
            if (row.updated_at) lastRemoteUpdatedAtRef.current = row.updated_at;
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
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      window.clearInterval(pollId);
      sb.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const { theme, lang, ...demoOnly } = state;
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoOnly));
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ theme, lang }));
    } catch {
      // ignore storage errors
    }

    if (skipNextRemotePush.current) {
      skipNextRemotePush.current = false;
      return;
    }

    if (supabase && dbStatus === "connected") {
      const nextTs = new Date().toISOString();
      lastRemoteUpdatedAtRef.current = nextTs;
      supabase
        .from("af_app_state")
        .upsert({
          id: SUPABASE_ROW_ID,
          payload: state,
          updated_at: nextTs,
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

  const matchedUser = state.users.find((u) => u.id === state.currentUserId);
  const isAuthenticated = Boolean(matchedUser);
  const currentUser = matchedUser ?? GUEST_USER;

  const applyMinimalThemeFade = (nextTheme: ThemeMode) => {
    const root = document.documentElement;
    root.classList.add("theme-transitioning");
    skipNextRemotePush.current = true;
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
    skipNextRemotePush.current = true;
    setState((prev) => ({ ...prev, lang }));
  };

  const toggleLang = () => {
    skipNextRemotePush.current = true;
    setState((prev) => ({
      ...prev,
      lang: prev.lang === "EN" ? "ID" : "EN",
    }));
  };

  const switchUser = (userId: string) => {
    const user = state.users.find((u) => u.id === userId);
    if (!user) return;
    skipNextRemotePush.current = true;
    setState((prev) => {
      const next = { ...prev, currentUserId: userId };
      try {
        const { theme, lang, ...demoOnly } = next;
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoOnly));
        localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ theme, lang }));
      } catch {
        // ignore
      }
      return next;
    });
    showToast(
      state.lang === "ID"
        ? `Beralih ke akun ${user.name}`
        : `Switched active user to ${user.name}`
    );
  };

  const joinCourse = async (rawCode: string) => {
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

    let baseState: AppState = state;
    if (supabase) {
      try {
        const { data } = await supabase
          .from("af_app_state")
          .select("payload")
          .eq("id", SUPABASE_ROW_ID)
          .maybeSingle();
        const remote = data?.payload as AppState | undefined;
        if (remote?.courses) {
          const courseMap = new Map<string, Course>();
          for (const c of state.courses) courseMap.set(c.id, c);
          for (const c of remote.courses) courseMap.set(c.id, c);
          baseState = {
            ...remote,
            courses: Array.from(courseMap.values()),
            currentUserId: state.currentUserId,
            theme: state.theme,
            lang: state.lang,
          };
        }
      } catch {
        // fallback to local courses
      }
    }

    const found = baseState.courses.find(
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
      const { nextState: reconciledState, changed } = reconcileCourseGroups(baseState);
      skipNextRemotePush.current = true;
      setState(reconciledState);
      if (changed && supabase) {
        try {
          await supabase.from("af_app_state").upsert({
            id: SUPABASE_ROW_ID,
            payload: reconciledState,
            updated_at: new Date().toISOString(),
          });
        } catch {
          // ignore
        }
      }
      return { ok: true, course: found };
    }

    const updatedCourse: Course = {
      ...found,
      studentCount: found.studentCount + 1,
      enrolledStudentIds: [...found.enrolledStudentIds, currentUser.id],
    };
    const enrolledSnapshot: AppState = {
      ...baseState,
      courses: baseState.courses.map((c) =>
        c.id === found.id ? updatedCourse : c
      ),
      assignments: baseState.assignments.map((a) =>
        a.courseId === found.id && a.excludedStudentIds?.includes(currentUser.id)
          ? {
              ...a,
              excludedStudentIds: a.excludedStudentIds.filter(
                (id) => id !== currentUser.id
              ),
            }
          : a
      ),
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: "course",
          groupName: found.code,
          actorName: currentUser.name,
          action: "joined course",
          target: `${found.title} (${found.code})`,
          timestamp: "Just now",
          type: "course",
        },
        ...baseState.activities,
      ],
    };
    const { nextState } = reconcileCourseGroups(enrolledSnapshot);

    skipNextRemotePush.current = true;
    setState(nextState);
    if (supabase) {
      try {
        await supabase.from("af_app_state").upsert({
          id: SUPABASE_ROW_ID,
          payload: nextState,
          updated_at: new Date().toISOString(),
        });
        setDbStatus("connected");
      } catch {
        // local fallback
      }
    }

    showToast(
      state.lang === "ID"
        ? `Berhasil bergabung ke ${found.title} (${found.code})`
        : `Joined ${found.title} (${found.code})`
    );
    return { ok: true, course: updatedCourse };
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
    const newAct = {
      id: `act-${Date.now()}`,
      groupId: "course",
      groupName: newCourse.code,
      actorName: currentUser.name,
      action: "created course",
      target: `${newCourse.title} · Join code ${joinCode}`,
      timestamp: "Just now",
      type: "course" as const,
    };

    if (supabase) {
      skipNextRemotePush.current = true;
    }
    setState((prev) => ({
      ...prev,
      courses: [newCourse, ...prev.courses],
      activities: [newAct, ...prev.activities],
    }));

    if (supabase) {
      const sb = supabase;
      (async () => {
        try {
          const { data } = await sb
            .from("af_app_state")
            .select("payload")
            .eq("id", SUPABASE_ROW_ID)
            .maybeSingle();
          const remote = (data?.payload as AppState | undefined) ?? state;
          const mergedCourses = [
            newCourse,
            ...(remote.courses ?? []).filter((c) => c.id !== newCourse.id),
          ];
          const mergedPayload: AppState = {
            ...remote,
            courses: mergedCourses,
            activities: [newAct, ...(remote.activities ?? [])],
          };
          await sb.from("af_app_state").upsert({
            id: SUPABASE_ROW_ID,
            payload: mergedPayload,
            updated_at: new Date().toISOString(),
          });
          setDbStatus("connected");
        } catch {
          // handled by local state
        }
      })();
    }

    showToast(
      state.lang === "ID"
        ? `Kelas ${newCourse.code} dibuat · Kode ${joinCode}`
        : `Created ${newCourse.code} · Join code ${joinCode}`
    );
    return newCourse;
  };

  const applyAndSyncMutation = (transform: (s: AppState) => AppState) => {
    if (supabase) {
      skipNextRemotePush.current = true;
    }
    setState((prev) => transform(prev));

    if (supabase) {
      const sb = supabase;
      (async () => {
        try {
          const { data } = await sb
            .from("af_app_state")
            .select("payload")
            .eq("id", SUPABASE_ROW_ID)
            .maybeSingle();
          const remote = (data?.payload as AppState | undefined) ?? state;
          const nextPayload = transform(remote);
          const nextTs = new Date().toISOString();
          lastRemoteUpdatedAtRef.current = nextTs;
          await sb.from("af_app_state").upsert({
            id: SUPABASE_ROW_ID,
            payload: nextPayload,
            updated_at: nextTs,
          });
          setDbStatus("connected");
        } catch {
          // handled locally
        }
      })();
    }
  };

  const updateCourse = (
    courseId: string,
    updates: { title: string; code: string; section: string; semester?: string }
  ) => {
    const cleanTitle = updates.title.trim();
    const cleanCode = updates.code.trim().toUpperCase();
    const cleanSection = updates.section.trim().toUpperCase() || "TI-08-01";
    const cleanSemester = updates.semester?.trim() || "Ganjil 2026/2027";
    if (!cleanTitle || !cleanCode) return;

    applyAndSyncMutation((s) => {
      const courseGroupIds = new Set(
        s.groups.filter((g) => g.courseId === courseId).map((g) => g.id)
      );
      return {
        ...s,
        courses: s.courses.map((c) =>
          c.id === courseId
            ? {
                ...c,
                title: cleanTitle,
                code: cleanCode,
                section: cleanSection,
                semester: cleanSemester,
              }
            : c
        ),
        assignments: s.assignments.map((a) =>
          a.courseId === courseId ? { ...a, courseCode: cleanCode } : a
        ),
        groups: s.groups.map((g) =>
          g.courseId === courseId ? { ...g, courseCode: cleanCode } : g
        ),
        handovers: s.handovers.map((h) =>
          courseGroupIds.has(h.groupId) ? { ...h, courseCode: cleanCode } : h
        ),
        reports: s.reports.map((r) =>
          courseGroupIds.has(r.groupId) ? { ...r, courseCode: cleanCode } : r
        ),
      };
    });
    showToast(state.lang === "ID" ? "Mata kuliah diperbarui" : "Course updated");
  };

  const deleteCourse = (courseId: string) => {
    applyAndSyncMutation((s) => {
      const removedGroupIds = new Set(
        s.groups.filter((g) => g.courseId === courseId).map((g) => g.id)
      );
      return {
        ...s,
        courses: s.courses.filter((c) => c.id !== courseId),
        assignments: s.assignments.filter((a) => a.courseId !== courseId),
        groups: s.groups.filter((g) => g.courseId !== courseId),
        subtasks: s.subtasks.filter((st) => !removedGroupIds.has(st.groupId)),
        handovers: s.handovers.filter((h) => !removedGroupIds.has(h.groupId)),
        reports: s.reports.filter((r) => !removedGroupIds.has(r.groupId)),
      };
    });

    showToast(state.lang === "ID" ? "Mata kuliah dihapus" : "Course deleted");
  };

  const createAssignment = (input: Omit<Assignment, "id" | "groupCount">) => {
    const course = state.courses.find((c) => c.id === input.courseId);
    const groupCount = course?.groupCount ?? 0;
    const newAssignment: Assignment = {
      ...input,
      id: `a-${Date.now()}`,
      groupCount,
    };
    const newAct = {
      id: `act-${Date.now()}`,
      groupId: "course",
      groupName: input.courseCode,
      actorName: currentUser.name,
      action: "published assignment",
      target: input.title,
      timestamp: "Just now",
      type: "course" as const,
    };

    if (supabase) {
      skipNextRemotePush.current = true;
    }
    setState((prev) => {
      const draft: AppState = {
        ...prev,
        assignments: [newAssignment, ...prev.assignments],
        activities: [newAct, ...prev.activities],
      };
      return reconcileCourseGroups(draft).nextState;
    });

    if (supabase) {
      const sb = supabase;
      (async () => {
        try {
          const { data } = await sb
            .from("af_app_state")
            .select("payload")
            .eq("id", SUPABASE_ROW_ID)
            .maybeSingle();
          const remote = (data?.payload as AppState | undefined) ?? state;
          const mergedAssignments = [
            newAssignment,
            ...(remote.assignments ?? []).filter((a) => a.id !== newAssignment.id),
          ];
          const reconciled = reconcileCourseGroups({
            ...remote,
            assignments: mergedAssignments,
            activities: [newAct, ...(remote.activities ?? [])],
          }).nextState;
          skipNextRemotePush.current = true;
          setState((prev) => ({
            ...reconciled,
            currentUserId: prev.currentUserId,
            theme: prev.theme,
            lang: prev.lang,
          }));
          await sb.from("af_app_state").upsert({
            id: SUPABASE_ROW_ID,
            payload: reconciled,
            updated_at: new Date().toISOString(),
          });
          setDbStatus("connected");
        } catch {
          // handled locally
        }
      })();
    }

    showToast(
      state.lang === "ID"
        ? "Tugas berhasil dipublikasikan"
        : "Assignment published"
    );
    return newAssignment;
  };

  const updateAssignment = (
    assignmentId: string,
    updates: { title: string; description: string; dueDate: string }
  ) => {
    const cleanTitle = updates.title.trim();
    const cleanDesc = updates.description.trim();
    const cleanDue = updates.dueDate.trim();
    if (!cleanTitle) return;

    applyAndSyncMutation((s) => ({
      ...s,
      assignments: s.assignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              title: cleanTitle,
              description: cleanDesc || a.description,
              dueDate: cleanDue || a.dueDate,
            }
          : a
      ),
      groups: s.groups.map((g) =>
        g.assignmentId === assignmentId ? { ...g, assignmentTitle: cleanTitle } : g
      ),
    }));
    showToast(state.lang === "ID" ? "Tugas diperbarui" : "Assignment updated");
  };

  const deleteAssignment = (assignmentId: string) => {
    applyAndSyncMutation((s) => {
      const removedGroupIds = new Set(
        s.groups.filter((g) => g.assignmentId === assignmentId).map((g) => g.id)
      );
      const nextGroups = s.groups.filter((g) => g.assignmentId !== assignmentId);
      return {
        ...s,
        assignments: s.assignments.filter((a) => a.id !== assignmentId),
        groups: nextGroups,
        courses: s.courses.map((c) => ({
          ...c,
          groupCount: nextGroups.filter((g) => g.courseId === c.id).length,
        })),
        subtasks: s.subtasks.filter((st) => !removedGroupIds.has(st.groupId)),
        handovers: s.handovers.filter((h) => !removedGroupIds.has(h.groupId)),
        reports: s.reports.filter((r) => !removedGroupIds.has(r.groupId)),
      };
    });

    showToast(state.lang === "ID" ? "Tugas dihapus" : "Assignment deleted");
  };

  const deleteGroup = (groupId: string) => {
    applyAndSyncMutation((s) => {
      const targetGroup = s.groups.find((g) => g.id === groupId);
      const nextGroups = s.groups.filter((g) => g.id !== groupId);
      const excludedIds = targetGroup ? targetGroup.members.map((m) => m.id) : [];

      return {
        ...s,
        groups: nextGroups,
        assignments: s.assignments.map((a) => {
          if (!targetGroup || a.id !== targetGroup.assignmentId) return a;
          const nextExcluded = Array.from(
            new Set([...(a.excludedStudentIds ?? []), ...excludedIds])
          );
          return {
            ...a,
            groupCount: nextGroups.filter((g) => g.assignmentId === a.id).length,
            excludedStudentIds: nextExcluded,
          };
        }),
        courses: s.courses.map((c) =>
          targetGroup && c.id === targetGroup.courseId
            ? {
                ...c,
                groupCount: nextGroups.filter((g) => g.courseId === c.id).length,
              }
            : c
        ),
        subtasks: s.subtasks.filter((st) => st.groupId !== groupId),
        handovers: s.handovers.filter((h) => h.groupId !== groupId),
        reports: s.reports.filter((r) => r.groupId !== groupId),
      };
    });
    showToast(state.lang === "ID" ? "Kelompok dihapus" : "Group deleted");
  };

  const removeStudentFromCourse = (courseId: string, studentId: string) => {
    applyAndSyncMutation((s) => {
      const courseGroupIds = new Set(
        s.groups.filter((g) => g.courseId === courseId).map((g) => g.id)
      );
      const nextSubtasks = s.subtasks.filter(
        (st) => !(courseGroupIds.has(st.groupId) && st.holderId === studentId)
      );
      const nextGroups = s.groups
        .map((g) => {
          if (g.courseId !== courseId) return g;
          const remainingMembers = g.members.filter((m) => m.id !== studentId);
          return { ...g, members: remainingMembers };
        })
        .filter((g) => g.courseId !== courseId || g.members.length > 0);

      return {
        ...s,
        courses: s.courses.map((c) => {
          if (c.id !== courseId) return c;
          const remainingEnrolled = (c.enrolledStudentIds ?? []).filter(
            (id) => id !== studentId
          );
          return {
            ...c,
            enrolledStudentIds: remainingEnrolled,
            studentCount: remainingEnrolled.length,
            groupCount: nextGroups.filter((g) => g.courseId === courseId).length,
          };
        }),
        assignments: s.assignments.map((a) =>
          a.courseId === courseId
            ? {
                ...a,
                groupCount: nextGroups.filter((g) => g.assignmentId === a.id).length,
              }
            : a
        ),
        groups: nextGroups,
        subtasks: nextSubtasks,
        handovers: s.handovers.filter(
          (h) =>
            !(
              courseGroupIds.has(h.groupId) &&
              (h.fromId === studentId || h.toId === studentId)
            )
        ),
      };
    });
    showToast(
      state.lang === "ID"
        ? "Mahasiswa dikeluarkan dari kelas"
        : "Student removed from course"
    );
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
    const groupName = group?.name ?? "Group";
    const courseCode = group?.courseCode ?? "COURSE";
    const newHandoverId = `ho-${Date.now()}`;

    const evUrl = input.evidenceUrl?.trim() || undefined;
    const evLabel =
      input.evidenceLabel?.trim() ||
      (evUrl ? evUrl : undefined) ||
      subtask.evidenceLabel;

    setState((prev) => ({
      ...prev,
      subtasks: prev.subtasks.map((s) => {
        if (s.id !== input.subtaskId) return s;
        const existingEvidences = s.evidences ?? [];
        const shouldAppendEvidence =
          (evUrl || input.evidenceLabel?.trim()) &&
          !existingEvidences.some(
            (ev) =>
              (evUrl && ev.url === evUrl) ||
              (!evUrl && input.evidenceLabel?.trim() && ev.label === input.evidenceLabel.trim())
          );
        const nextEvidences = shouldAppendEvidence
          ? [
              ...existingEvidences,
              {
                id: `ev-${Date.now()}`,
                label: evLabel || input.note.slice(0, 48),
                url: evUrl ?? "",
                addedBy: currentUser.name,
                addedAt: "Just now",
              },
            ]
          : existingEvidences;
        return {
          ...s,
          status: "handover_pending",
          pendingToId: recipient.id,
          pendingToName: recipient.name,
          handoverNote: input.note,
          evidenceUrl: evUrl ?? s.evidenceUrl,
          evidenceLabel: evLabel ?? s.evidenceLabel,
          evidences: nextEvidences,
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
        };
      }),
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
    if (!ho || ho.status !== "pending") return;
    setState((prev) => {
      const latestHo = prev.handovers.find((h) => h.id === handoverId);
      if (!latestHo || latestHo.status !== "pending") return prev;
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
    if (!ho || ho.status !== "pending") return;
    setState((prev) => {
      const latestHo = prev.handovers.find((h) => h.id === handoverId);
      if (!latestHo || latestHo.status !== "pending") return prev;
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

  const deleteSubtaskEvidence = (subtaskId: string, evidenceId: string) => {
    setState((prev) => ({
      ...prev,
      subtasks: prev.subtasks.map((s) => {
        if (s.id !== subtaskId) return s;
        const remaining = (s.evidences ?? []).filter((ev) => ev.id !== evidenceId);
        const firstWithUrl = remaining.find((ev) => ev.url);
        return {
          ...s,
          evidences: remaining,
          evidenceUrl: firstWithUrl?.url,
          evidenceLabel: remaining[0]?.label,
        };
      }),
    }));
    showToast(state.lang === "ID" ? "Bukti dihapus" : "Evidence removed");
  };

  const reassignSubtask = (
    subtaskId: string,
    newMemberId: string,
    newDueDate?: string
  ) => {
    const st = state.subtasks.find((s) => s.id === subtaskId);
    if (!st) return;
    const group = state.groups.find((g) => g.id === st.groupId);
    const member =
      state.users.find((u) => u.id === newMemberId) ??
      group?.members.find((m) => m.id === newMemberId);
    if (!member) return;
    const groupName = group?.name ?? "Team Orion";
    const effectiveDue = newDueDate?.trim() || "8 Dec 2026";

    setState((prev) => ({
      ...prev,
      subtasks: prev.subtasks.map((s) =>
        s.id === subtaskId
          ? {
              ...s,
              holderId: member.id,
              holderName: member.name,
              status: "holding",
              dueDate: effectiveDue,
              updatedAt: `Reassigned to ${member.name.split(" ")[0]}`,
              history: [
                ...(s.history ?? []),
                {
                  id: `h-${Date.now()}`,
                  actor: currentUser.name,
                  action: `reassigned sub-task from ${st.holderName} to ${member.name}, new due ${effectiveDue}`,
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
          target: `${st.title} from ${st.holderName} to ${member.name}, new due ${effectiveDue}`,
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
          body: `${currentUser.name} reassigned "${st.title}" to you (new due ${effectiveDue}).`,
          timestamp: "Just now",
          read: false,
          href: "/student/workspace",
        },
        ...(st.holderId && st.holderId !== member.id
          ? [
              {
                id: `notif-${Date.now() + 1}`,
                userId: st.holderId,
                title: "Sub-task reassigned",
                body: `${currentUser.name} reassigned "${st.title}" to ${member.name}.`,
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
        ? `Sub-tugas dipindahkan ke ${member.name}`
        : `Reassigned "${st.title}" to ${member.name}`
    );
  };

  const remindMember = (
    targetName: string,
    context: string,
    targetUserId?: string
  ) => {
    const now = Date.now();
    const lastSent = lastReminderRef.current[targetName] ?? 0;
    if (now - lastSent < 60_000) {
      showToast(
        state.lang === "ID"
          ? "Pengingat sudah dikirim barusan"
          : "Reminder already sent just now"
      );
      return;
    }
    lastReminderRef.current[targetName] = now;
    const matchedUser =
      (targetUserId && state.users.find((u) => u.id === targetUserId)) ||
      state.users.find(
        (u) =>
          u.name.toLowerCase() === targetName.toLowerCase() ||
          targetName.toLowerCase().includes(u.name.split(" ")[0].toLowerCase())
      );

    const matchedGroup = state.groups.find((g) => g.name === targetName);
    const recipientIds: string[] = matchedUser
      ? [matchedUser.id]
      : matchedGroup
      ? matchedGroup.members.map((m) => m.id)
      : [];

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
          groupId: matchedGroup?.id ?? "course",
          groupName: matchedGroup?.name ?? "Group",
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
    const lecturerName = course?.lecturerName ?? "Lecturer";
    const lecturerId = course?.lecturerId ?? "u-mikhael";
    const targetUser = state.users.find((u) => u.name === input.targetMemberName);
    const clockNow = formatNowClock();
    const reportId = `rep-${Date.now()}`;

    applyAndSyncMutation((prev) => ({
      ...prev,
      reports: [
        {
          id: reportId,
          groupId: input.groupId,
          groupName: group?.name ?? "Group",
          courseCode: group?.courseCode ?? "COURSE",
          reporterId: currentUser.id,
          reporterName: currentUser.name,
          targetMemberId: targetUser?.id,
          targetMemberName: input.targetMemberName,
          lecturerId,
          lecturerName,
          reason: input.reason,
          createdAt: clockNow,
          receivedByLecturerAt: clockNow,
          status: "open",
          timeline: [
            {
              id: `rt-${Date.now()}-1`,
              actor: currentUser.name,
              actionEn: "Submitted inactivity report",
              actionId: "Mengirim laporan ketidaktifan",
              timestamp: clockNow,
            },
            {
              id: `rt-${Date.now()}-2`,
              actor: lecturerName,
              actionEn: "Delivered to lecturer inbox",
              actionId: "Diterima di kotak laporan dosen",
              timestamp: clockNow,
            },
          ],
        },
        ...prev.reports,
      ],
      activities: [
        {
          id: `act-${Date.now()}`,
          groupId: input.groupId,
          groupName: group?.name ?? "Group",
          actorName: currentUser.name,
          action: "reported inactivity",
          target: input.targetMemberName,
          timestamp: clockNow,
          type: "report",
        },
        ...prev.activities,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}-lec`,
          userId: lecturerId,
          title: "New inactive-member report",
          body: `${group?.name ?? "Group"}: report regarding ${input.targetMemberName} (${clockNow}).`,
          timestamp: clockNow,
          read: false,
          href: "/lecturer/reports",
        },
        ...(targetUser
          ? [
              {
                id: `notif-${Date.now()}-tgt`,
                userId: targetUser.id,
                title: "Inactivity report submitted",
                body: `An anonymous teammate in ${group?.name ?? "your group"} flagged inactivity (${clockNow}).`,
                timestamp: clockNow,
                read: false,
                href: "/student/reports",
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

  const resolveReport = (
    reportId: string,
    lecturerNote?: string,
    verdict: ReportVerdict = "valid_inactive"
  ) => {
    const clockNow = formatNowClock();
    const targetReport = state.reports.find((r) => r.id === reportId);
    const verdictEn =
      verdict === "false_alarm"
        ? "Lecturer decided: Report unfounded (member is active)"
        : "Lecturer decided: Confirmed inactive / action required";
    const verdictId =
      verdict === "false_alarm"
        ? "Keputusan dosen: Laporan tidak terbukti (anggota aktif bekerja)"
        : "Keputusan dosen: Terbukti kurang aktif / ditindaklanjuti";

    applyAndSyncMutation((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: "resolved",
              verdict,
              lecturerViewedAt: r.lecturerViewedAt ?? clockNow,
              resolvedAt: clockNow,
              lecturerName: r.lecturerName ?? currentUser.name,
              lecturerNote: lecturerNote?.trim() || r.lecturerNote,
              timeline: [
                ...(r.timeline ?? []),
                {
                  id: `rt-${Date.now()}`,
                  actor: currentUser.name,
                  actionEn: lecturerNote?.trim()
                    ? `${verdictEn} — "${lecturerNote.trim()}"`
                    : verdictEn,
                  actionId: lecturerNote?.trim()
                    ? `${verdictId} — "${lecturerNote.trim()}"`
                    : verdictId,
                  timestamp: clockNow,
                },
              ],
            }
          : r
      ),
      notifications: targetReport
        ? [
            ...(targetReport.reporterId
              ? [
                  {
                    id: `notif-${Date.now()}-rep`,
                    userId: targetReport.reporterId,
                    title: "Lecturer decided on report",
                    body: `${currentUser.name}: ${verdictEn}`,
                    timestamp: clockNow,
                    read: false,
                    href: "/student/reports",
                  },
                ]
              : []),
            ...(targetReport.targetMemberId
              ? [
                  {
                    id: `notif-${Date.now()}-tgt`,
                    userId: targetReport.targetMemberId,
                    title: "Lecturer decision on report",
                    body: `${currentUser.name}: ${verdictEn}`,
                    timestamp: clockNow,
                    read: false,
                    href: "/student/reports",
                  },
                ]
              : []),
            ...prev.notifications,
          ]
        : prev.notifications,
    }));
    showToast(
      state.lang === "ID"
        ? verdict === "false_alarm"
          ? "Diputuskan tidak terbukti / anggota aktif"
          : "Diputuskan terbukti tidak aktif"
        : verdict === "false_alarm"
        ? "Marked unfounded — member active"
        : "Marked confirmed inactive"
    );
  };

  const updateReportNote = (reportId: string, lecturerNote: string) => {
    const clockNow = formatNowClock();
    applyAndSyncMutation((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              lecturerNote,
              lecturerViewedAt: r.lecturerViewedAt ?? clockNow,
              timeline: [
                ...(r.timeline ?? []),
                {
                  id: `rt-${Date.now()}`,
                  actor: currentUser.name,
                  actionEn: `Updated lecturer note: "${lecturerNote}"`,
                  actionId: `Memperbarui catatan dosen: "${lecturerNote}"`,
                  timestamp: clockNow,
                },
              ],
            }
          : r
      ),
    }));
    showToast(state.lang === "ID" ? "Catatan dosen disimpan" : "Lecturer note saved");
  };

  const markReportsViewedByLecturer = () => {
    if (currentUser.role !== "lecturer") return;
    const needsMark = state.reports.some(
      (r) => r.status === "open" && !r.lecturerViewedAt
    );
    if (!needsMark) return;
    const clockNow = formatNowClock();
    applyAndSyncMutation((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.status === "open" && !r.lecturerViewedAt
          ? {
              ...r,
              lecturerViewedAt: clockNow,
              lecturerName: r.lecturerName ?? currentUser.name,
              timeline: [
                ...(r.timeline ?? []),
                {
                  id: `rt-${Date.now()}-${r.id}`,
                  actor: currentUser.name,
                  actionEn: "Lecturer opened & reviewed report",
                  actionId: "Dosen membuka & meninjau laporan",
                  timestamp: clockNow,
                },
              ],
            }
          : r
      ),
    }));
  };

  const recordReportAction = (
    reportId: string,
    actionEn: string,
    actionId: string
  ) => {
    const clockNow = formatNowClock();
    applyAndSyncMutation((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              lecturerViewedAt: r.lecturerViewedAt ?? clockNow,
              timeline: [
                ...(r.timeline ?? []),
                {
                  id: `rt-${Date.now()}`,
                  actor: currentUser.name,
                  actionEn,
                  actionId,
                  timestamp: clockNow,
                },
              ],
            }
          : r
      ),
    }));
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

  const submitThesisChapter = (input: {
    chapterId: string;
    draftUrl: string;
    draftLabel: string;
    studentNote: string;
  }) => {
    setState((prev) => {
      const chapters = prev.thesisChapters ?? INITIAL_STATE.thesisChapters ?? [];
      const target = chapters.find((c) => c.id === input.chapterId);
      return {
        ...prev,
        thesisChapters: chapters.map((c) =>
          c.id === input.chapterId
            ? {
                ...c,
                status: "in_review" as const,
                draftUrl: input.draftUrl,
                draftLabel: input.draftLabel,
                studentNote: input.studentNote,
                updatedAt: "Submitted just now",
              }
            : c
        ),
        notifications: target
          ? [
              {
                id: `notif-${Date.now()}`,
                userId: target.advisorId,
                title: state.lang === "ID" ? "Draf bab masuk" : "Thesis draft submitted",
                body: `${currentUser.name} submitted ${state.lang === "ID" ? target.titleId : target.titleEn}.`,
                timestamp: "Just now",
                read: false,
                href: "/thesis",
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });
    showToast(
      state.lang === "ID"
        ? "Draf bab dikirim ke dosen pembimbing"
        : "Chapter draft sent to advisor"
    );
  };

  const approveThesisChapter = (chapterId: string, advisorNote?: string) => {
    setState((prev) => {
      const chapters = prev.thesisChapters ?? INITIAL_STATE.thesisChapters ?? [];
      const current = chapters.find((c) => c.id === chapterId);
      const nextChapter = current
        ? chapters.find((c) => c.order > current.order && c.status === "waiting")
        : undefined;

      return {
        ...prev,
        thesisChapters: chapters.map((c) => {
          if (c.id === chapterId) {
            return {
              ...c,
              status: "approved" as const,
              advisorNote: advisorNote?.trim() || c.advisorNote || "Approved",
              updatedAt: "Approved just now",
            };
          }
          if (nextChapter && c.id === nextChapter.id) {
            return {
              ...c,
              status: "drafting" as const,
              updatedAt: "Unlocked for drafting",
            };
          }
          return c;
        }),
        notifications: current
          ? [
              {
                id: `notif-${Date.now()}`,
                userId: current.studentId,
                title: state.lang === "ID" ? "Bab skripsi disetujui" : "Thesis chapter approved",
                body: `${current.advisorName} approved ${state.lang === "ID" ? current.titleId : current.titleEn}.`,
                timestamp: "Just now",
                read: false,
                href: "/thesis",
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });
    showToast(
      state.lang === "ID"
        ? "Bab disetujui & bab berikutnya dibuka"
        : "Chapter approved & next chapter unlocked"
    );
  };

  const returnThesisChapter = (chapterId: string, advisorNote: string) => {
    setState((prev) => {
      const chapters = prev.thesisChapters ?? INITIAL_STATE.thesisChapters ?? [];
      const current = chapters.find((c) => c.id === chapterId);
      return {
        ...prev,
        thesisChapters: chapters.map((c) =>
          c.id === chapterId
            ? {
                ...c,
                status: "revision" as const,
                advisorNote,
                updatedAt: "Revision requested",
              }
            : c
        ),
        notifications: current
          ? [
              {
                id: `notif-${Date.now()}`,
                userId: current.studentId,
                title: state.lang === "ID" ? "Revisi bab skripsi" : "Thesis revision requested",
                body: `${current.advisorName}: ${advisorNote}`,
                timestamp: "Just now",
                read: false,
                href: "/thesis",
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });
    showToast(
      state.lang === "ID"
        ? "Catatan revisi dikirim ke mahasiswa"
        : "Revision request sent to student"
    );
  };

  const resetDemoData = () => {
    suppressGuardToastRef.current = true;
    lastReminderRef.current = {};
    localStorage.removeItem(DEMO_STORAGE_KEY);
    setState((prev) => ({
      ...INITIAL_STATE,
      theme: prev.theme,
      lang: prev.lang,
    }));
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
    router.replace("/student");
    showToast(
      state.lang === "ID"
        ? "Data demo dikembalikan ke awal"
        : "Demo data reset to initial state"
    );
  };

  const computeInitials = (fullName: string) => {
    const parts = fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "AF";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  };

  const syncUserRow = async (user: User) => {
    if (!supabase) return;
    try {
      const baseRow = {
        id: user.id,
        name: user.name,
        initials: user.initials,
        email: user.email,
        role: user.role,
        institution: user.institution,
        student_id: user.studentId ?? null,
      };
      const { error } = await supabase.from("af_users").upsert({
        ...baseRow,
        password: user.password ?? null,
      });
      if (error && error.message?.toLowerCase().includes("password")) {
        await supabase.from("af_users").upsert(baseRow);
      } else if (error) {
        console.warn("[AcademiaFlow] af_users upsert failed:", error.message);
      }
    } catch (err) {
      console.warn("[AcademiaFlow] af_users sync error:", err);
    }
  };

  const registerUser: AppContextValue["registerUser"] = async (input) => {
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanName = input.name.trim();
    if (!cleanName || !cleanEmail.includes("@")) {
      return {
        ok: false,
        error:
          state.lang === "ID"
            ? "Nama dan email valid wajib diisi."
            : "Valid name and email are required.",
      };
    }

    const exists = state.users.some(
      (u) => u.email.trim().toLowerCase() === cleanEmail
    );
    if (exists) {
      return {
        ok: false,
        error:
          state.lang === "ID"
            ? "Email sudah terdaftar. Silakan masuk."
            : "This email is already registered. Please sign in.",
      };
    }

    const newUser: User = {
      id: `u-${Date.now()}`,
      name: cleanName,
      initials: computeInitials(cleanName),
      email: cleanEmail,
      role: input.role,
      institution: input.institution.trim() || "Telkom University Surabaya",
      studentId: input.role === "student" ? input.studentId?.trim() || undefined : undefined,
      password: input.password?.trim() || undefined,
    };

    const nextUsers = [...state.users, newUser];
    const nextState: AppState = {
      ...state,
      users: nextUsers,
      currentUserId: newUser.id,
    };
    setState(nextState);
    try {
      const { theme: _t, lang: _l, ...demoOnly } = nextState;
      void _t;
      void _l;
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoOnly));
    } catch {
      // ignore storage errors
    }
    await syncUserRow(newUser);
    if (supabase && dbStatus === "connected") {
      await supabase.from("af_app_state").upsert({
        id: SUPABASE_ROW_ID,
        payload: nextState,
        updated_at: new Date().toISOString(),
      });
    }
    showToast(
      state.lang === "ID"
        ? `Akun ${newUser.name} dibuat`
        : `Account ${newUser.name} created`
    );
    return { ok: true, user: newUser };
  };

  const signInWithEmail: AppContextValue["signInWithEmail"] = async (
    email,
    password
  ) => {
    const cleanEmail = email.trim().toLowerCase();
    const mergedMap = new Map<string, User>();
    for (const u of INITIAL_STATE.users) mergedMap.set(u.email.toLowerCase(), u);
    for (const u of state.users) mergedMap.set(u.email.toLowerCase(), u);

    // Refresh from Supabase first so accounts created on other devices are found
    if (supabase) {
      try {
        const { data } = await supabase
          .from("af_app_state")
          .select("payload")
          .eq("id", SUPABASE_ROW_ID)
          .maybeSingle();
        const remote = data?.payload as AppState | undefined;
        if (remote?.users?.length) {
          for (const u of remote.users) {
            mergedMap.set(u.email.toLowerCase(), u);
          }
          const mergedUsers = Array.from(mergedMap.values());
          skipNextRemotePush.current = true;
          setState((prev) => ({
            ...remote,
            users: mergedUsers,
            currentUserId: prev.currentUserId,
            theme: prev.theme,
            lang: prev.lang,
          }));
        }
      } catch {
        // fallback to local pool
      }
    }

    const found = mergedMap.get(cleanEmail);
    if (!found) {
      return {
        ok: false,
        error:
          state.lang === "ID"
            ? "Akun tidak ditemukan. Periksa email atau daftar akun baru."
            : "Account not found. Check your email or create a new account.",
      };
    }

    if (
      found.password &&
      password !== undefined &&
      password !== found.password
    ) {
      return {
        ok: false,
        error:
          state.lang === "ID" ? "Kata sandi tidak sesuai." : "Incorrect password.",
      };
    }

    skipNextRemotePush.current = true;
    setState((prev) => ({ ...prev, currentUserId: found.id }));
    showToast(
      state.lang === "ID"
        ? `Masuk sebagai ${found.name}`
        : `Signed in as ${found.name}`
    );
    return { ok: true, user: found };
  };

  const updateProfile: AppContextValue["updateProfile"] = async (updates) => {
    const cleanName = updates.name.trim();
    const cleanEmail = updates.email.trim().toLowerCase();
    if (!cleanName || !cleanEmail.includes("@")) {
      return {
        ok: false,
        error:
          state.lang === "ID"
            ? "Nama dan email valid wajib diisi."
            : "Valid name and email are required.",
      };
    }

    const emailTaken = state.users.some(
      (u) => u.id !== currentUser.id && u.email.trim().toLowerCase() === cleanEmail
    );
    if (emailTaken) {
      return {
        ok: false,
        error:
          state.lang === "ID"
            ? "Email sudah digunakan akun lain."
            : "Email is already used by another account.",
      };
    }

    const nextInitials = computeInitials(cleanName);
    const updatedUser: User = {
      ...currentUser,
      name: cleanName,
      initials: nextInitials,
      email: cleanEmail,
      institution: updates.institution.trim() || currentUser.institution,
      studentId:
        currentUser.role === "student"
          ? updates.studentId?.trim() || undefined
          : undefined,
      password:
        updates.password && updates.password.trim().length > 0
          ? updates.password.trim()
          : currentUser.password,
    };

    const nextState: AppState = {
      ...state,
      users: state.users.map((u) => (u.id === currentUser.id ? updatedUser : u)),
      groups: state.groups.map((g) => ({
        ...g,
        members: g.members.map((m) =>
          m.id === currentUser.id
            ? { ...m, name: cleanName, initials: nextInitials }
            : m
        ),
      })),
      subtasks: state.subtasks.map((s) => ({
        ...s,
        holderName: s.holderId === currentUser.id ? cleanName : s.holderName,
        pendingToName:
          s.pendingToId === currentUser.id ? cleanName : s.pendingToName,
      })),
      courses: state.courses.map((c) =>
        c.lecturerId === currentUser.id ? { ...c, lecturerName: cleanName } : c
      ),
    };

    setState(nextState);
    await syncUserRow(updatedUser);
    if (supabase && dbStatus === "connected") {
      await supabase.from("af_app_state").upsert({
        id: SUPABASE_ROW_ID,
        payload: nextState,
        updated_at: new Date().toISOString(),
      });
    }
    showToast(
      state.lang === "ID"
        ? "Profil disimpan & disinkronkan ke Supabase"
        : "Profile saved & synced to Supabase"
    );
    return { ok: true };
  };

  const deleteAccount: AppContextValue["deleteAccount"] = async (userId) => {
    const nextUsers = state.users.filter((u) => u.id !== userId);
    const nextCurrentId =
      state.currentUserId === userId ? (nextUsers[0]?.id ?? "") : state.currentUserId;
    const nextState: AppState = {
      ...state,
      users: nextUsers,
      currentUserId: nextCurrentId,
    };
    setState(nextState);
    if (supabase) {
      try {
        await supabase.from("af_users").delete().eq("id", userId);
        if (dbStatus === "connected") {
          await supabase.from("af_app_state").upsert({
            id: SUPABASE_ROW_ID,
            payload: nextState,
            updated_at: new Date().toISOString(),
          });
        }
      } catch {
        // ignore
      }
    }
    showToast(state.lang === "ID" ? "Akun dihapus" : "Account deleted");
    if (!nextCurrentId) {
      router.replace("/auth/sign-in");
    }
    return true;
  };

  const signOut = () => {
    suppressGuardToastRef.current = true;
    skipNextRemotePush.current = true;
    setState((prev) => ({ ...prev, currentUserId: "" }));
    router.replace("/auth/sign-in");
    showToast(state.lang === "ID" ? "Berhasil keluar" : "Signed out");
  };

  return (
    <AppContext.Provider
      value={{
        state,
        hydrated,
        isAuthenticated,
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
        updateCourse,
        deleteCourse,
        createAssignment,
        updateAssignment,
        deleteAssignment,
        deleteGroup,
        removeStudentFromCourse,
        handoverBaton,
        acceptHandover,
        returnHandover,
        submitToLecturer,
        addSubtaskEvidence,
        deleteSubtaskEvidence,
        reassignSubtask,
        remindMember,
        submitInactiveReport,
        resolveReport,
        updateReportNote,
        markReportsViewedByLecturer,
        recordReportAction,
        markNotificationRead,
        markAllNotificationsRead,
        submitThesisChapter,
        approveThesisChapter,
        returnThesisChapter,
        resetDemoData,
        consumeSuppressGuardToast,
        registerUser,
        signInWithEmail,
        updateProfile,
        deleteAccount,
        signOut,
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
