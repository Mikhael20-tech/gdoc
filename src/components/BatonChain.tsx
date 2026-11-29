"use client";

import { Subtask } from "@/lib/types";

export function BatonChain({
  subtasks,
  onSelectSubtask,
}: {
  subtasks: Subtask[];
  onSelectSubtask?: (subtask: Subtask) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
      {subtasks.map((st, idx) => {
        const firstName = st.holderName.split(" ")[0];
        const pendingFirstName = st.pendingToName?.split(" ")[0];
        const initials = st.holderName
          .split(" ")
          .slice(0, 2)
          .map((n) => n[0])
          .join("");

        const holderText =
          st.status === "handover_pending" && pendingFirstName
            ? `${firstName} → ${pendingFirstName}`
            : firstName;

        const cardStyle =
          st.status === "holding" || st.status === "handover_pending"
            ? "border-baton-amber/40 bg-baton-amber/[0.06] hover:border-baton-amber/70"
            : st.status === "overdue"
            ? "border-status-overdue/40 bg-status-overdue/[0.05] hover:border-status-overdue/70"
            : st.status === "returned"
            ? "border-status-returned/40 bg-status-returned/[0.05] hover:border-status-returned/70"
            : st.status === "done"
            ? "border-status-done/30 bg-status-done/[0.04] hover:border-status-done/60"
            : "border-light-border dark:border-dark-border bg-light-surface-elevated/50 dark:bg-dark-surface-elevated/40 hover:border-light-on-surface-tertiary dark:hover:border-dark-on-surface-tertiary";

        return (
          <button
            key={st.id}
            type="button"
            onClick={() => onSelectSubtask?.(st)}
            style={{ animationDelay: `${idx * 55}ms` }}
            className={`animate-fade-up rounded-xl border p-3 flex flex-col gap-2 text-left group transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none ${cardStyle}`}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-2">
                {st.status === "done" ? (
                  <span
                    className="w-4 h-4 rounded-full bg-status-done inline-flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  >
                    <svg
                      width="9"
                      height="9"
                      viewBox="0 0 8 8"
                      fill="none"
                      stroke="#0E0F11"
                      strokeWidth="1.6"
                    >
                      <path
                        d="M1.5 4.2L3.2 5.8L6.5 2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                ) : st.status === "holding" || st.status === "handover_pending" ? (
                  <span
                    className="w-3 h-3 rounded-full bg-baton-amber shrink-0 animate-baton-pulse transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                ) : st.status === "overdue" ? (
                  <span
                    className="w-3 h-3 rounded-full bg-status-overdue shrink-0 transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                ) : st.status === "returned" ? (
                  <span
                    className="w-3 h-3 rounded-full bg-status-returned shrink-0 transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className="w-3 h-3 rounded-full border border-light-on-surface-tertiary dark:border-dark-on-surface-tertiary shrink-0 transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                )}
                <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  0{st.order}
                </span>
              </div>

              {onSelectSubtask && (
                <span className="text-[12px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-200">
                  ›
                </span>
              )}
            </div>

            <span className="text-[12px] font-medium leading-4 line-clamp-1 text-light-on-surface dark:text-dark-on-surface">
              {st.title}
            </span>

            <div className="flex items-center gap-1.5 mt-auto pt-0.5">
              <span className="w-4 h-4 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-[9px] font-medium inline-flex items-center justify-center shrink-0">
                {initials}
              </span>
              <span className="font-mono text-[11px] truncate text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {holderText}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
