"use client";

import { SubtaskStatus } from "@/lib/types";

const STATUS_META: Record<
  SubtaskStatus,
  {
    labelEn: string;
    labelId: string;
    dotClass: string;
    pillClass: string;
  }
> = {
  waiting: {
    labelEn: "Waiting",
    labelId: "Menunggu",
    dotClass: "bg-status-waiting",
    pillClass:
      "bg-light-surface-elevated/90 dark:bg-dark-surface-elevated/80 text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-border dark:border-dark-border",
  },
  holding: {
    labelEn: "Holding baton",
    labelId: "Memegang estafet",
    dotClass: "bg-status-holding",
    pillClass:
      "bg-baton-amber/12 text-baton-amber-light dark:text-baton-amber border-baton-amber/30",
  },
  handover_pending: {
    labelEn: "Handover pending",
    labelId: "Serah terima tertunda",
    dotClass: "border border-baton-amber bg-baton-amber/40",
    pillClass:
      "bg-baton-amber/12 text-baton-amber-light dark:text-baton-amber border-baton-amber/30",
  },
  done: {
    labelEn: "Done",
    labelId: "Selesai",
    dotClass: "bg-status-done",
    pillClass:
      "bg-status-done/12 text-status-done border-status-done/30",
  },
  returned: {
    labelEn: "Returned",
    labelId: "Dikembalikan",
    dotClass: "bg-status-returned",
    pillClass:
      "bg-status-returned/12 text-status-returned border-status-returned/30",
  },
  overdue: {
    labelEn: "Overdue",
    labelId: "Terlambat",
    dotClass: "bg-status-overdue",
    pillClass:
      "bg-status-overdue/12 text-status-overdue border-status-overdue/30",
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
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[12px] font-medium transition-colors duration-200 ${meta.pillClass}`}
    >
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
