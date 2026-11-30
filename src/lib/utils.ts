import { Group, Language, Subtask, SubtaskStatus } from "./types";

const DEMO_TODAY = new Date(2026, 11, 5); // 5 Dec 2026

const MONTH_INDEX: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Mei: 4, Jun: 5,
  Jul: 6, Aug: 7, Agu: 7, Sep: 8, Oct: 9, Okt: 9, Nov: 10, Dec: 11, Des: 11,
};

const MONTH_NAMES_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function parseDemoDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const isoMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }
  const dmyMatch = dateStr.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (dmyMatch) {
    const m = MONTH_INDEX[dmyMatch[2]];
    if (m !== undefined) {
      return new Date(Number(dmyMatch[3]), m, Number(dmyMatch[1]));
    }
  }
  return null;
}

export function formatDemoDateFromIso(iso: string): string {
  const d = parseDemoDate(iso);
  if (!d) return iso;
  return `${d.getDate()} ${MONTH_NAMES_EN[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatNowClock(): string {
  const now = new Date();
  const time = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const date = `${now.getDate()} ${MONTH_NAMES_EN[now.getMonth()]} ${now.getFullYear()}`;
  return `${time} · ${date}`;
}

export function getEffectiveSubtaskStatus(st: Subtask): SubtaskStatus {
  if (st.status === "done") return "done";
  const due = parseDemoDate(st.dueDate);
  if (due && due.getTime() < DEMO_TODAY.getTime()) {
    return "overdue";
  }
  if (st.status === "overdue" && due && due.getTime() >= DEMO_TODAY.getTime()) {
    return "holding";
  }
  return st.status;
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeOptionalUrl(raw: string): { ok: boolean; url?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, url: undefined };
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(candidate);
    if ((u.protocol === "http:" || u.protocol === "https:") && u.hostname.includes(".")) {
      return { ok: true, url: u.toString() };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

export interface ComputedMemberStats {
  id: string;
  name: string;
  initials: string;
  roleLabel: string;
  contributionPct: number;
  acceptedHandovers: number;
  avgHoldHours: number | null;
}

/**
 * Single source of truth for group contribution percentages (Tugas 2).
 * Only sub-tasks with status === "done" (accepted by next holder or submitted to lecturer) count.
 * Uses largest-remainder rounding so percentages always sum to 100% (or 0% if none done).
 */
export function computeContribution(
  group: Group,
  allSubtasks: Subtask[]
): {
  members: ComputedMemberStats[];
  hasAcceptedWork: boolean;
  progressPct: number;
} {
  const groupSubtasks = allSubtasks.filter((s) => s.groupId === group.id);
  const doneSubtasks = groupSubtasks.filter((s) => s.status === "done");
  const progressPct =
    groupSubtasks.length > 0
      ? Math.round((doneSubtasks.length / groupSubtasks.length) * 100)
      : group.progressPct;

  const hasAcceptedWork = doneSubtasks.length > 0;
  if (!hasAcceptedWork) {
    return {
      hasAcceptedWork: false,
      progressPct,
      members: group.members.map((m) => ({
        id: m.id,
        name: m.name,
        initials: m.initials,
        roleLabel: m.roleLabel,
        contributionPct: 0,
        acceptedHandovers: 0,
        avgHoldHours: null,
      })),
    };
  }

  const rawPoints = group.members.map((m) => {
    const memberDone = doneSubtasks.filter((s) => s.holderId === m.id);
    const weightSum = memberDone.reduce((sum, s) => sum + (s.weight ?? 1), 0);
    return {
      member: m,
      weightSum,
      acceptedHandovers: memberDone.length,
    };
  });

  const totalWeight = rawPoints.reduce((sum, item) => sum + item.weightSum, 0);
  if (totalWeight === 0) {
    return {
      hasAcceptedWork: false,
      progressPct,
      members: group.members.map((m) => ({
        id: m.id,
        name: m.name,
        initials: m.initials,
        roleLabel: m.roleLabel,
        contributionPct: 0,
        acceptedHandovers: 0,
        avgHoldHours: null,
      })),
    };
  }

  // Largest-remainder method so sum is exactly 100%
  const exactPcts = rawPoints.map((r) => (r.weightSum / totalWeight) * 100);
  const floored = exactPcts.map((p) => Math.floor(p));
  const remainder = 100 - floored.reduce((a, b) => a + b, 0);

  const remainders = exactPcts
    .map((p, idx) => ({ idx, frac: p - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    floored[remainders[i % remainders.length].idx] += 1;
  }

  return {
    hasAcceptedWork: true,
    progressPct,
    members: rawPoints.map((r, idx) => ({
      id: r.member.id,
      name: r.member.name,
      initials: r.member.initials,
      roleLabel: r.member.roleLabel,
      contributionPct: floored[idx],
      acceptedHandovers: r.acceptedHandovers,
      avgHoldHours: r.acceptedHandovers > 0 ? r.member.avgHoldHours : null,
    })),
  };
}

/**
 * Format English date strings like "5 Dec 2026" or "20 Dec 2026 · 23:59" into ID ("Des") when lang === "ID".
 */
export function localizeDateText(text: string, lang: Language): string {
  if (lang === "EN") return text;
  return text
    .replace(/\bDec\b/g, "Des")
    .replace(/\bOct\b/g, "Okt")
    .replace(/\bAug\b/g, "Agu")
    .replace(/\bMay\b/g, "Mei");
}

/**
 * Format a JS Date using Intl.DateTimeFormat for EN (en-GB) or ID (id-ID).
 */
export function formatIntlDate(date: Date, lang: Language): string {
  const formatted = new Intl.DateTimeFormat(lang === "ID" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  return lang === "ID" ? formatted.replace(/\bDec\b/g, "Des") : formatted;
}

/**
 * Pluralization helper (Tugas 8).
 */
export function formatCount(
  count: number,
  enOne: string,
  enOther: string,
  idLabel: string,
  lang: Language
): string {
  if (lang === "ID") return `${count} ${idLabel}`;
  const rule = new Intl.PluralRules("en").select(count);
  return `${count} ${rule === "one" ? enOne : enOther}`;
}

/**
 * Localize group issueSummary template (Tugas 5).
 */
export function localizeGroupIssue(
  issueSummary: string | undefined,
  lang: Language
): string {
  if (!issueSummary) return lang === "ID" ? "Lancar" : "On track";
  if (lang === "EN") return issueSummary;

  // Template translations for common seed patterns
  if (issueSummary.includes("overdue (")) {
    return issueSummary.replace("overdue (", "terlambat (");
  }
  const noHandoverMatch = issueSummary.match(/^No handover for (\d+) days$/);
  if (noHandoverMatch) {
    return `Tidak ada serah terima selama ${noHandoverMatch[1]} hari`;
  }
  const multiOverdueMatch = issueSummary.match(/^(\d+) sub-tasks overdue$/);
  if (multiOverdueMatch) {
    return `${multiOverdueMatch[1]} sub-tugas terlambat`;
  }
  return issueSummary;
}

/**
 * Format duration in hours (e.g. "14h" EN / "14j" ID).
 */
export function formatHours(hours: number, lang: Language): string {
  return lang === "ID" ? `${hours}j` : `${hours}h`;
}

/**
 * Localize relative timestamp strings ("Just now", "5 min ago", "2h ago") and dates.
 */
export function localizeRelativeTime(ts: string, lang: Language): string {
  const withMonth = localizeDateText(ts, lang);
  if (lang === "EN") return withMonth;
  if (withMonth === "Just now") return "Baru saja";
  return withMonth
    .replace(/\bJust now\b/g, "Baru saja")
    .replace(/\b(\d+)\s*min ago\b/g, "$1 menit lalu")
    .replace(/\b(\d+)\s*h ago\b/g, "$1 jam lalu")
    .replace(/\b(\d+)\s*d ago\b/g, "$1 hari lalu");
}

/**
 * Localize ActivityEvent actor, action, and target dynamically so EN <-> ID updates existing events.
 */
export function localizeActivityEvent(
  act: { actorName: string; action: string; target: string },
  lang: Language
): { actorName: string; action: string; target: string } {
  if (lang === "EN") {
    return {
      actorName: act.actorName,
      action: act.action,
      target: act.target,
    };
  }

  const actorName = act.actorName === "System" ? "Sistem" : act.actorName;

  const actionMap: Record<string, string> = {
    "handed over": "menyerahkan",
    accepted: "menerima",
    "returned baton": "mengembalikan",
    "flagged overdue": "menandai terlambat",
    "sent reminder to": "mengirim pengingat ke",
    "reported inactivity": "melaporkan ketidakaktifan",
    reassigned: "memindahkan",
    "published assignment": "memublikasikan tugas",
    "submitted to lecturer": "mengirim ke dosen",
    "joined course": "bergabung ke mata kuliah",
    "created course": "membuat mata kuliah",
    "resolved report for": "menandai selesai laporan untuk",
    "approved thesis chapter": "menyetujui bab skripsi",
    "requested revision on": "meminta revisi pada",
  };

  const action = actionMap[act.action] ?? act.action;

  let target = act.target;
  if (act.action === "accepted") {
    target = target.replace(/ from /g, " dari ");
  } else if (act.action === "reassigned") {
    target = target
      .replace(/ from /g, " dari ")
      .replace(/ to /g, " ke ")
      .replace(/, new due /g, ", tenggat baru ");
    target = localizeDateText(target, lang);
  } else if (act.action === "reported inactivity") {
    target = target.replace(/^on /, "pada ");
  } else if (act.action === "sent reminder to") {
    target = target.replace(/overdue \(([^)]+)\)/g, "terlambat ($1)");
  }

  return { actorName, action, target };
}

/**
 * Localize NotificationItem title and body dynamically when lang === "ID".
 */
export function localizeNotification(
  n: { title: string; body: string },
  lang: Language
): { title: string; body: string } {
  if (lang === "EN") return { title: n.title, body: n.body };

  const titleMap: Record<string, string> = {
    "Handover from Raka Pratama": "Serah terima dari Raka Pratama",
    "Handover accepted": "Serah terima diterima",
    "Handover returned": "Serah terima dikembalikan",
    "Sub-task overdue": "Sub-tugas terlambat",
    "Lecturer reminder": "Pengingat dosen",
    "Sub-task reassigned": "Sub-tugas dipindahkan",
    "Sub-task reassigned to you": "Sub-tugas dipindahkan ke Anda",
    "Inactivity report filed": "Laporan ketidakaktifan diajukan",
    "New course created": "Mata kuliah baru dibuat",
    "Joined course": "Bergabung ke mata kuliah",
    "New assignment published": "Tugas baru dipublikasikan",
  };

  let title = titleMap[n.title] ?? n.title;
  if (title.startsWith("Handover from ")) {
    title = title.replace("Handover from ", "Serah terima dari ");
  }

  let body = n.body;
  body = body
    .replace(/^Waiting for your review: /, "Menunggu tinjauan Anda: ")
    .replace(/^You are now the active holder of /, "Anda sekarang pemegang aktif ")
    .replace(/ is overdue since ([^.]+)\.?$/, " terlambat sejak $1.")
    .replace(/ has been marked overdue in /, " ditandai terlambat di ")
    .replace(/ sent a reminder: /, " mengirim pengingat: ")
    .replace(/ sent you a reminder on /, " mengirim pengingat untuk ")
    .replace(/overdue \(([^)]+)\)/g, "terlambat ($1)")
    .replace(/ reassigned /, " memindahkan ")
    .replace(/ to you \(new due ([^)]+)\)\.?$/, " kepada Anda (tenggat baru $1).")
    .replace(/ to you\.$/, " kepada Anda.")
    .replace(/ to ([^.]+)\.$/, " ke $1.")
    .replace(/ returned (.+?) \((.+)\)$/, " mengembalikan $1 ($2)")
    .replace(/ accepted (.+?) in /, " menerima $1 di ")
    .replace(/ accepted ([^.]+)\.?$/, " menerima $1.")
    .replace(/ filed an inactivity report on /, " mengajukan laporan ketidakaktifan pada ");

  body = localizeDateText(body, lang);
  return { title, body };
}

