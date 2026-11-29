"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { BatonChain } from "@/components/BatonChain";
import { StatusDot } from "@/components/StatusDot";
import { useApp } from "@/lib/store";
import { Subtask } from "@/lib/types";

export default function GroupWorkspacePage() {
  const {
    state,
    currentUser,
    handoverBaton,
    markSubtaskDone,
    remindMember,
    submitInactiveReport,
  } = useApp();

  const group = state.groups.find((g) => g.id === "g-orion") ?? state.groups[0];
  const subtasks = state.subtasks.filter((s) => s.groupId === group.id);
  const eligibleSubtasks = subtasks.filter(
    (s) => s.status !== "done" && s.status !== "handover_pending"
  );
  const recipientOptions = group.members.filter((m) => m.id !== currentUser.id);
  const groupActivities = state.activities.filter((a) => a.groupId === group.id);

  const [tab, setTab] = useState<"baton" | "contribution" | "activity">("baton");
  const [selectedSubtaskId, setSelectedSubtaskId] = useState<string | null>(null);
  const selectedSubtask =
    subtasks.find((s) => s.id === selectedSubtaskId) ?? null;

  const [handoverOpen, setHandoverOpen] = useState(false);
  const [handoverSubtaskId, setHandoverSubtaskId] = useState<string>(
    eligibleSubtasks[0]?.id ?? ""
  );
  const [toMemberId, setToMemberId] = useState<string>(
    recipientOptions[0]?.id ?? ""
  );
  const [handoverNote, setHandoverNote] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState(
    "https://github.com/team-orion/campus-library/pull/14"
  );

  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState("Bima Santoso");
  const [reportReason, setReportReason] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedSubtaskId(null);
        setHandoverOpen(false);
        setReportOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openHandoverFor = (st?: Subtask) => {
    const targetSubtask =
      st && st.status !== "done" && st.status !== "handover_pending"
        ? st
        : eligibleSubtasks[0];
    setHandoverSubtaskId(targetSubtask?.id ?? "");
    if (!recipientOptions.some((m) => m.id === toMemberId)) {
      setToMemberId(recipientOptions[0]?.id ?? "");
    }
    setHandoverOpen(true);
  };

  const handleHandoverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoverNote.trim() || !handoverSubtaskId || !toMemberId) return;
    handoverBaton({
      subtaskId: handoverSubtaskId,
      toMemberId,
      note: handoverNote.trim(),
      evidenceUrl: evidenceUrl.trim() || undefined,
      evidenceLabel: evidenceUrl.trim() ? "GitHub PR / Evidence" : undefined,
    });
    setHandoverNote("");
    setHandoverOpen(false);
    setSelectedSubtaskId(null);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    submitInactiveReport({
      groupId: group.id,
      targetMemberName: reportTarget,
      reason: reportReason.trim(),
    });
    setReportReason("");
    setReportOpen(false);
  };

  return (
    <AppShell breadcrumb={`${group.name} · ${group.courseCode}`}>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-tight">
              {group.name}
            </h1>
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {group.courseCode}
            </span>
          </div>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {group.assignmentTitle} · Due 20 Dec 2026
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="min-h-[36px] px-3 rounded-lg border border-light-border dark:border-dark-border text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            Report inactive member
          </button>
          <button
            type="button"
            onClick={() => openHandoverFor()}
            disabled={eligibleSubtasks.length === 0}
            className="min-h-[36px] px-4 rounded-lg bg-baton-amber text-on-baton-amber text-[13px] font-medium hover:opacity-90 disabled:opacity-40"
          >
            Hand over baton
          </button>
        </div>
      </section>

      {/* Baton Chain Overview */}
      <section className="bento-card glass-card-hover rounded-3xl border p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium">Relay chain</span>
          <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {subtasks.filter((s) => s.status === "done").length} of {subtasks.length} done
          </span>
        </div>
        <BatonChain
          subtasks={subtasks}
          onSelectSubtask={(st) => setSelectedSubtaskId(st.id)}
        />
      </section>

      {/* Tabs */}
      <div className="border-b border-light-border dark:border-dark-border flex items-center gap-6">
        {(
          [
            { id: "baton", label: "Sub-tasks" },
            { id: "contribution", label: "Contribution" },
            { id: "activity", label: "Activity" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors ${
              tab === t.id
                ? "border-baton-amber text-light-on-surface dark:text-dark-on-surface"
                : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "baton" && (
        <div
          key="tab-baton"
          className="animate-tab-enter overflow-x-auto border-t border-light-border dark:border-dark-border"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border dark:border-dark-border h-9 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="font-normal pr-4">#</th>
                <th className="font-normal pr-4">Sub-task</th>
                <th className="font-normal pr-4">Current holder</th>
                <th className="font-normal pr-4">Status</th>
                <th className="font-normal pr-4">Due</th>
                <th className="font-normal text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {subtasks.map((st) => (
                <tr
                  key={st.id}
                  onClick={() => setSelectedSubtaskId(st.id)}
                  className="border-b border-light-border dark:border-dark-border h-11 hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated cursor-pointer"
                >
                  <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {st.order}
                  </td>
                  <td className="pr-4 text-[13px] font-medium">{st.title}</td>
                  <td className="pr-4 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="inline-flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border text-[10px] font-medium inline-flex items-center justify-center shrink-0">
                        {st.holderName
                          .split(" ")
                          .slice(0, 2)
                          .map((n) => n[0])
                          .join("")}
                      </span>
                      <span>
                        {st.holderName}
                        {st.pendingToName ? ` → ${st.pendingToName.split(" ")[0]}` : ""}
                      </span>
                    </span>
                  </td>
                  <td className="pr-4">
                    <StatusDot status={st.status} lang={state.lang} />
                  </td>
                  <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {st.dueDate}
                  </td>
                  <td
                    className="text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-3">
                      {st.status !== "done" && st.status !== "handover_pending" && (
                        <button
                          type="button"
                          onClick={() => openHandoverFor(st)}
                          className="text-[12px] font-medium text-baton-amber-light dark:text-baton-amber hover:underline"
                        >
                          Hand over
                        </button>
                      )}
                      {st.status === "overdue" && (
                        <button
                          type="button"
                          onClick={() => remindMember(st.holderName, st.title)}
                          className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                        >
                          Remind
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedSubtaskId(st.id)}
                        className="text-[12px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary hover:text-light-on-surface dark:hover:text-dark-on-surface"
                      >
                        Detail ›
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "contribution" && (
        <div key="tab-contribution" className="animate-tab-enter flex flex-col gap-4">
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Contribution share is calculated from completed sub-tasks, verified
            handovers, and evidence commits.
          </p>
          <div className="border-t border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">
            {group.members.map((m) => (
              <div
                key={m.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-[200px]">
                  <span className="w-7 h-7 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border text-[12px] font-medium inline-flex items-center justify-center">
                    {m.initials}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-[13px] font-medium">{m.name}</span>
                    <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {m.roleLabel}
                    </span>
                  </div>
                </div>

                <div className="flex-1 max-w-md flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ease-out ${
                        m.id === currentUser.id
                          ? "bg-baton-amber"
                          : "bg-light-on-surface-variant dark:bg-dark-on-surface-variant"
                      }`}
                      style={{ width: `${m.contributionPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[12px] w-10 text-right tabular-nums">
                    {m.contributionPct}%
                  </span>
                </div>

                <div className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-4 tabular-nums">
                  <span>{m.handoversCompleted} handovers</span>
                  <span>avg {m.avgHoldHours}h hold</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "activity" && (
        <div
          key="tab-activity"
          className="animate-tab-enter border-t border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border"
        >
          {groupActivities.map((act) => (
            <div key={act.id} className="py-3 flex items-center justify-between gap-4">
              <p className="text-[13px]">
                <span className="font-medium">{act.actorName}</span>{" "}
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {act.action}
                </span>{" "}
                <span>{act.target}</span>
              </p>
              <span className="font-mono text-[12px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary shrink-0">
                {act.timestamp}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Sub-task Detail Drawer */}
      {selectedSubtask && (
        <div
          className="animate-backdrop-fade fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          onClick={() => setSelectedSubtaskId(null)}
        >
          <div
            className="animate-drawer-right w-full max-w-[440px] h-full glass-elevated border-l p-6 flex flex-col gap-5 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-light-border dark:border-dark-border">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Sub-task {selectedSubtask.order} · {group.name}
                </span>
                <h2 className="text-[18px] font-semibold">
                  {selectedSubtask.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubtaskId(null)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>

            <StatusDot status={selectedSubtask.status} lang={state.lang} />

            <p className="text-[13px] leading-5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {selectedSubtask.description}
            </p>

            <div className="grid grid-cols-2 gap-4 py-3 border-t border-b border-light-border dark:border-dark-border text-[13px]">
              <div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Current holder
                </div>
                <div className="font-medium mt-0.5">{selectedSubtask.holderName}</div>
              </div>
              <div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Due date
                </div>
                <div className="font-mono mt-0.5">{selectedSubtask.dueDate}</div>
              </div>
            </div>

            {selectedSubtask.evidenceUrl && (
              <div className="flex flex-col gap-1">
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Evidence
                </span>
                <a
                  href={selectedSubtask.evidenceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[12px] text-baton-amber-light dark:text-baton-amber hover:underline break-all"
                >
                  {selectedSubtask.evidenceLabel || selectedSubtask.evidenceUrl}
                </a>
              </div>
            )}

            {selectedSubtask.handoverNote && (
              <div className="flex flex-col gap-1">
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Handover note
                </span>
                <p className="text-[13px] p-3 rounded-lg bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border">
                  {selectedSubtask.handoverNote}
                </p>
              </div>
            )}

            <div className="mt-auto pt-4 border-t border-light-border dark:border-dark-border flex items-center gap-2">
              {selectedSubtask.status !== "done" && (
                <>
                  {selectedSubtask.status !== "handover_pending" && (
                    <button
                      type="button"
                      onClick={() => openHandoverFor(selectedSubtask)}
                      className="flex-1 h-9 rounded-lg bg-baton-amber text-on-baton-amber text-[13px] font-medium"
                    >
                      Hand over baton
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      markSubtaskDone(selectedSubtask.id);
                      setSelectedSubtaskId(null);
                    }}
                    className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border text-[13px]"
                  >
                    Mark done
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hand Over Baton Modal */}
      {handoverOpen && (
        <div
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
          onClick={() => setHandoverOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-[480px] rounded-2xl border glass-elevated p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">Hand over the baton</h2>
              <button
                type="button"
                onClick={() => setHandoverOpen(false)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleHandoverSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">Sub-task</label>
                {eligibleSubtasks.length === 0 ? (
                  <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No sub-tasks are currently eligible for handover.
                  </p>
                ) : (
                  <select
                    value={handoverSubtaskId}
                    onChange={(e) => setHandoverSubtaskId(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                  >
                    {eligibleSubtasks.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.order}. {s.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">Hand over to</label>
                <select
                  value={recipientOptions.some((m) => m.id === toMemberId) ? toMemberId : recipientOptions[0]?.id ?? ""}
                  onChange={(e) => setToMemberId(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                >
                  {recipientOptions.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.roleLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  Evidence link (GitHub PR / Figma / Drive)
                </label>
                <input
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[12px]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">Handover note</label>
                <textarea
                  required
                  rows={3}
                  value={handoverNote}
                  onChange={(e) => setHandoverNote(e.target.value)}
                  placeholder="Summarize what is complete and what the next holder should check..."
                  className="p-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setHandoverOpen(false)}
                  className="h-9 px-4 rounded-lg border border-light-border dark:border-dark-border text-[13px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={eligibleSubtasks.length === 0}
                  className="h-9 px-4 rounded-lg bg-baton-amber text-on-baton-amber text-[13px] font-medium disabled:opacity-40"
                >
                  Send baton
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Inactive Member Drawer */}
      {reportOpen && (
        <div
          className="animate-backdrop-fade fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          onClick={() => setReportOpen(false)}
        >
          <div
            className="animate-drawer-right w-full max-w-[420px] h-full glass-elevated border-l p-6 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-light-border dark:border-dark-border">
              <h2 className="text-[16px] font-semibold">Report inactive member</h2>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              This report is sent privately to Dr. Sari Wulandari along with the
              group&apos;s handover timeline.
            </p>
            <form onSubmit={handleReportSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">Member</label>
                <select
                  value={reportTarget}
                  onChange={(e) => setReportTarget(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                >
                  {group.members.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">Reason & context</label>
                <textarea
                  required
                  rows={4}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Describe missed deadlines, unanswered handovers, or blockers..."
                  className="p-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="h-9 px-4 rounded-lg border border-light-border dark:border-dark-border text-[13px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-status-overdue text-white text-[13px] font-medium"
                >
                  Submit report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

