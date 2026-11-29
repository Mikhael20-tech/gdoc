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
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
      {subtasks.map((st, idx) => {
        const isLast = idx === subtasks.length - 1;
        const firstName = st.holderName.split(" ")[0];
        const pendingFirstName = st.pendingToName?.split(" ")[0];

        const label =
          st.status === "handover_pending" && pendingFirstName
            ? `${st.order} · ${firstName}→${pendingFirstName}`
            : `${st.order} · ${firstName}`;

        const labelColor =
          st.status === "holding" || st.status === "handover_pending"
            ? "text-baton-amber-light dark:text-baton-amber"
            : st.status === "overdue"
            ? "text-status-overdue"
            : st.status === "returned"
            ? "text-status-returned"
            : "text-light-on-surface-variant dark:text-dark-on-surface-variant";

        return (
          <button
            key={st.id}
            type="button"
            onClick={() => onSelectSubtask?.(st)}
            style={{ animationDelay: `${idx * 55}ms` }}
            className="animate-fade-up flex flex-col gap-1.5 text-left group focus-visible:outline-none"
          >
            <div className="flex items-center w-full">
              {st.status === "done" ? (
                <span
                  className="w-3.5 h-3.5 rounded-full bg-status-done inline-flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-125"
                  aria-hidden="true"
                >
                  <svg
                    width="8"
                    height="8"
                    viewBox="0 0 8 8"
                    fill="none"
                    stroke="#0E0F11"
                    strokeWidth="1.5"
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
                  className="w-3.5 h-3.5 rounded-full bg-baton-amber shrink-0 animate-baton-pulse transition-transform duration-200 group-hover:scale-125"
                  aria-hidden="true"
                />
              ) : st.status === "overdue" ? (
                <span
                  className="w-3.5 h-3.5 rounded-full border-2 border-status-overdue shrink-0 transition-transform duration-200 group-hover:scale-125"
                  aria-hidden="true"
                />
              ) : st.status === "returned" ? (
                <span
                  className="w-3.5 h-3.5 rounded-full border-2 border-status-returned shrink-0 transition-transform duration-200 group-hover:scale-125"
                  aria-hidden="true"
                />
              ) : (
                <span
                  className="w-3.5 h-3.5 rounded-full border border-light-border dark:border-dark-border shrink-0 transition-transform duration-200 group-hover:scale-125"
                  aria-hidden="true"
                />
              )}

              {!isLast && (
                <div className="hidden sm:block flex-1 h-px bg-light-border dark:bg-dark-border ml-1.5" />
              )}
            </div>
            <span
              className={`font-mono text-[12px] leading-4 truncate group-hover:underline ${labelColor}`}
              title={st.title}
            >
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

