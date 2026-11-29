"use client";

import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";

export default function LecturerReportsPage() {
  const { state, resolveReport, remindMember } = useApp();
  const openReports = state.reports.filter((r) => r.status === "open");
  const resolvedReports = state.reports.filter((r) => r.status === "resolved");

  return (
    <AppShell breadcrumb="Reports inbox">
      <section className="flex flex-col gap-1 pb-4 border-b border-light-border dark:border-dark-border">
        <h1 className="text-[24px] font-semibold tracking-tight">
          Reports inbox
        </h1>
        <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Inactive-member reports submitted by students, paired with handover logs.
        </p>
      </section>

      {openReports.length === 0 ? (
        <div className="rounded-[10px] border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-10 text-center flex flex-col items-center gap-2">
          <span className="text-[15px] font-medium">Inbox zero</span>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            There are no open inactive-member reports across your courses.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {openReports.map((rep) => (
            <div
              key={rep.id}
              className="rounded-[10px] border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-5 flex flex-col gap-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {rep.courseCode} · {rep.groupName} · {rep.createdAt}
                  </span>
                  <h2 className="text-[16px] font-semibold">
                    Reported member: {rep.targetMemberName}
                  </h2>
                  <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Submitted by {rep.reporterName}
                  </span>
                </div>
                <span className="inline-flex items-center gap-2 text-[12px] text-status-overdue">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-overdue" />
                  Open
                </span>
              </div>

              <p className="text-[13px] p-3 rounded-lg bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border">
                {rep.reason}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => resolveReport(rep.id)}
                  className="h-9 px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
                >
                  Mark resolved
                </button>
                <button
                  type="button"
                  onClick={() =>
                    remindMember(rep.targetMemberName, `${rep.groupName} check-in`)
                  }
                  className="h-9 px-4 rounded-lg border border-light-border dark:border-dark-border text-[13px]"
                >
                  Send warning nudge
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {resolvedReports.length > 0 && (
        <section className="flex flex-col gap-2 pt-4">
          <h2 className="text-[15px] font-semibold">Resolved</h2>
          <div className="border-t border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">
            {resolvedReports.map((r) => (
              <div key={r.id} className="py-3 flex items-center justify-between">
                <span className="text-[13px]">
                  {r.targetMemberName} ({r.groupName})
                </span>
                <span className="text-[12px] text-status-done">Resolved</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

