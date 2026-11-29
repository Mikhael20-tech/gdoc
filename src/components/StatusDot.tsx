"use client";

import { SubtaskStatus } from "@/lib/types";

const STATUS_META: Record<
  SubtaskStatus,
  { labelEn: string; labelId: string; dotClass: string; textClass: string }
> = {
  waiting: {
    labelEn: "Waiting",
    labelId: "Menunggu",
    dotClass: "bg-status-waiting",
    textClass: "text-light-on-surface-variant dark:text-dark-on-surface-variant",
  },
  holding: {
    labelEn: "Holding baton",
    labelId: "Memegang estafet",
    dotClass: "bg-status-holding",
    textClass: "text-baton-amber-light dark:text-baton-amber",
  },
  handover_pending: {
    labelEn: "Handover pending",
    labelId: "Serah terima tertunda",
    dotClass: "border border-baton-amber bg-transparent",
    textClass: "text-baton-amber-light dark:text-baton-amber",
  },
  done: {
    labelEn: "Done",
    labelId: "Selesai",
    dotClass: "bg-status-done",
    textClass: "text-light-on-surface-variant dark:text-dark-on-surface-variant",
  },
  returned: {
    labelEn: "Returned",
    labelId: "Dikembalikan",
    dotClass: "bg-status-returned",
    textClass: "text-status-returned",
  },
  overdue: {
    labelEn: "Overdue",
    labelId: "Terlambat",
    dotClass: "bg-status-overdue",
    textClass: "text-status-overdue",
  },
};

export function StatusDot({
  status,
  lang = "EN",
  customLabel,
}: {
  status: SubtaskStatus;
  lang?: "EN" | "ID";
  customLabel?: string;
}) {
  const meta = STATUS_META[status];
  const label = customLabel ?? (lang === "ID" ? meta.labelId : meta.labelEn);
  const isPulsing = status === "holding" || status === "handover_pending";
  return (
    <span className={`inline-flex items-center gap-2 text-[13px] ${meta.textClass}`}>
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass} ${
          isPulsing ? "animate-baton-pulse" : ""
        }`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}

