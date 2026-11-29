"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { StatusDot } from "@/components/StatusDot";
import { useApp } from "@/lib/store";

export default function IncomingHandoversPage() {
  const { state, currentUser, acceptHandover, returnHandover } = useApp();
  const [returningId, setReturningId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState("");

  const pending = state.handovers.filter(
    (h) => h.status === "pending" && h.toId === currentUser.id
  );
  const pendingOthers = state.handovers.filter(
    (h) => h.status === "pending" && h.toId !== currentUser.id
  );
  const history = state.handovers.filter((h) => h.status !== "pending");

  const handleReturn = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!returnReason.trim()) return;
    returnHandover(id, returnReason.trim());
    setReturningId(null);
    setReturnReason("");
  };

  return (
    <AppShell breadcrumb="Handovers">
      <section className="flex flex-col gap-1 pb-4 border-b border-light-border dark:border-dark-border">
        <h1 className="text-[24px] font-semibold tracking-tight">
          Incoming handovers
        </h1>
        <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Review attached evidence before accepting the baton or returning it with a note.
        </p>
      </section>

      {pending.length === 0 ? (
        <div className="rounded-[10px] border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-8 text-center flex flex-col items-center gap-2">
          <span className="text-[14px] font-medium">No pending handovers for you</span>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No batons are currently waiting for {currentUser.name.split(" ")[0]}&apos;s acceptance.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {pending.map((ho) => (
            <div
              key={ho.id}
              className="rounded-[10px] border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-5 flex flex-col gap-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {ho.groupName} · {ho.courseCode} · Sent {ho.sentAt}
                  </span>
                  <h2 className="text-[16px] font-semibold">{ho.subtaskTitle}</h2>
                  <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    From <strong className="text-light-on-surface dark:text-dark-on-surface">{ho.fromName}</strong> →{" "}
                    <strong className="text-light-on-surface dark:text-dark-on-surface">{ho.toName}</strong>
                  </span>
                </div>
                <StatusDot status="handover_pending" lang={state.lang} />
              </div>

              <p className="text-[13px] p-3 rounded-lg bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border">
                {ho.note}
              </p>

              {ho.evidenceUrl && (
                <div className="text-[12px]">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant mr-2">
                    Evidence:
                  </span>
                  <a
                    href={ho.evidenceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-baton-amber-light dark:text-baton-amber hover:underline"
                  >
                    {ho.evidenceLabel || ho.evidenceUrl}
                  </a>
                </div>
              )}

              {returningId === ho.id ? (
                <form
                  onSubmit={(e) => handleReturn(e, ho.id)}
                  className="flex flex-col gap-3 pt-2 border-t border-light-border dark:border-dark-border"
                >
                  <label className="text-[13px] font-medium">
                    What needs to be fixed before you can accept?
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    placeholder="e.g. Missing foreign key on loan_items.book_id..."
                    className="p-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReturningId(null)}
                      className="h-8 px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-8 px-3 rounded-lg bg-status-returned text-white text-[12px] font-medium"
                    >
                      Confirm return
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => acceptHandover(ho.id)}
                    className="h-9 px-4 rounded-lg bg-baton-amber text-on-baton-amber text-[13px] font-medium hover:opacity-90"
                  >
                    Accept baton
                  </button>
                  <button
                    type="button"
                    onClick={() => setReturningId(ho.id)}
                    className="h-9 px-4 rounded-lg border border-light-border dark:border-dark-border text-[13px] hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                  >
                    Return with note
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pendingOthers.length > 0 && (
        <section className="flex flex-col gap-3 pt-2">
          <h2 className="text-[15px] font-semibold">Waiting on teammates</h2>
          <div className="border-t border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">
            {pendingOthers.map((ho) => (
              <div key={ho.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-[13px] font-medium">{ho.subtaskTitle}</span>
                  <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {ho.fromName} → {ho.toName} · Sent {ho.sentAt}
                  </span>
                </div>
                <StatusDot
                  status="handover_pending"
                  customLabel={`Waiting for ${ho.toName.split(" ")[0]}`}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="flex flex-col gap-3 pt-4">
          <h2 className="text-[15px] font-semibold">Recent decisions</h2>
          <div className="border-t border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">
            {history.map((h) => (
              <div key={h.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-[13px] font-medium">{h.subtaskTitle}</span>
                  <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {h.fromName} → {h.toName}
                    {h.returnReason ? ` · "${h.returnReason}"` : ""}
                  </span>
                </div>
                <StatusDot
                  status={h.status === "accepted" ? "done" : "returned"}
                  customLabel={h.status === "accepted" ? "Accepted" : "Returned"}
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}

