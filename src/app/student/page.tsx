"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { BatonChain } from "@/components/BatonChain";
import { StatusDot } from "@/components/StatusDot";
import { useApp } from "@/lib/store";
import {
  getEffectiveSubtaskStatus,
  localizeActivityEvent,
  localizeDateText,
  localizeRelativeTime,
} from "@/lib/utils";

export default function StudentDashboardPage() {
  const { state, currentUser, joinCourse, remindMember } = useApp();
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const isId = state.lang === "ID";

  const myGroup =
    state.groups.find((g) => g.members.some((m) => m.id === currentUser.id)) ??
    state.groups[0];
  const orionSubtasks = myGroup
    ? state.subtasks.filter((s) => s.groupId === myGroup.id)
    : [];
  const myHeldSubtask = orionSubtasks.find((s) => {
    const eff = getEffectiveSubtaskStatus(s);
    return (
      s.holderId === currentUser.id &&
      (eff === "holding" || eff === "returned" || eff === "overdue")
    );
  });
  const heldCount = orionSubtasks.filter((s) => {
    const eff = getEffectiveSubtaskStatus(s);
    return s.holderId === currentUser.id && (eff === "holding" || eff === "returned");
  }).length;
  const incomingForMe = state.handovers.filter(
    (h) => h.status === "pending" && h.toId === currentUser.id
  );
  const myPendingSent = orionSubtasks.find(
    (s) => s.holderId === currentUser.id && getEffectiveSubtaskStatus(s) === "handover_pending"
  );
  const myNextWaiting = orionSubtasks.find(
    (s) => s.holderId === currentUser.id && getEffectiveSubtaskStatus(s) === "waiting"
  );
  const overdueCount = orionSubtasks.filter(
    (s) => getEffectiveSubtaskStatus(s) === "overdue"
  ).length;
  const orionDonePct =
    orionSubtasks.length > 0
      ? Math.round(
          (orionSubtasks.filter((s) => s.status === "done").length /
            orionSubtasks.length) *
            100
        )
      : 0;

  // C6: Student activity feed only shows events from their own group
  const myGroupActivities = state.activities.filter(
    (a) => (myGroup && a.groupId === myGroup.id) || a.type === "course"
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setJoinOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const res = joinCourse(joinCode);
    if (!res.ok) {
      setJoinError(res.error ?? (isId ? "Kode tidak valid" : "Invalid code"));
      return;
    }
    setJoinError("");
    setJoinCode("");
    setJoinOpen(false);
  };

  return (
    <AppShell breadcrumb={isId ? "Beranda" : "Dashboard"}>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold tracking-tight">
            {isId ? "Beranda" : "Dashboard"}
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId ? "Kamis, 5 Des 2026" : "Thursday, 5 Dec 2026"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setJoinOpen(true)}
          className="min-h-[36px] px-4 rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated self-start sm:self-auto"
        >
          {isId ? "Gabung mata kuliah" : "Join a course"}
        </button>
      </section>

      {/* Bento KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Estafet dipegang" : "Batons held"}
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="8" r="5" />
                <path d="M8 5v3l2 1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <span className="text-[30px] font-bold tracking-tight tabular-nums leading-none">
            {heldCount}
          </span>
        </div>

        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {incomingForMe.length > 0
                ? isId
                  ? "Perlu ditinjau"
                  : "To review"
                : isId
                ? "Menunggu diterima"
                : "Waiting for acceptance"}
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-baton-amber-light dark:text-baton-amber">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M2.5 8h11M10 4.5L13.5 8 10 11.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <span className="text-[30px] font-bold tracking-tight tabular-nums leading-none">
            {incomingForMe.length > 0 ? incomingForMe.length : myPendingSent ? 1 : 0}
          </span>
        </div>

        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Tugas terlambat" : "Overdue tasks"}
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-status-overdue">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="8" r="5.5" />
                <path d="M8 5v3.5M8 10.8v.2" strokeLinecap="round" />
              </svg>
            </span>
          </div>
          <span className="text-[30px] font-bold tracking-tight tabular-nums leading-none text-status-overdue">
            {overdueCount}
          </span>
        </div>

        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Progres kelompok" : "Group progress"}
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-status-done">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <span className="text-[30px] font-bold tracking-tight tabular-nums leading-none">
            {orionDonePct}%
          </span>
        </div>
      </section>

      {/* Next Action Banner when incoming handover exists */}
      {incomingForMe.length > 0 && (
        <section className="animate-fade-up bento-card rounded-3xl border border-baton-amber/40 bg-baton-amber/[0.06] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-baton-amber animate-baton-pulse shrink-0 mt-1.5 sm:mt-0" />
            <div className="flex flex-col gap-0.5">
              <span className="text-[14px] font-semibold">
                {isId
                  ? `${incomingForMe[0].fromName} mengirim "${incomingForMe[0].subtaskTitle}" ke kamu`
                  : `${incomingForMe[0].fromName} sent "${incomingForMe[0].subtaskTitle}" to you`}
              </span>
              <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {incomingForMe[0].note}
              </span>
            </div>
          </div>
          <Link
            href="/student/handovers"
            className="min-h-[36px] px-4 inline-flex items-center justify-center rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium hover:opacity-90 shrink-0"
          >
            {isId ? "Tinjau & Terima →" : "Review & Accept →"}
          </Link>
        </section>
      )}

      {/* Bento Two-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="flex flex-col gap-6 min-w-0">
          {/* Your baton (E2: dynamic per user state) */}
          <section className="bento-card glass-card-hover rounded-3xl border p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">
                {isId ? "Estafet Anda" : "Your baton"}
              </h2>
              <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {orionSubtasks.filter((s) => s.status === "done").length}/{orionSubtasks.length}{" "}
                {isId ? "selesai" : "done"}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex flex-col gap-2">
                  {myHeldSubtask ? (
                    <>
                      <span className="text-[14px] font-medium">
                        {isId
                          ? `Kamu memegang: ${myHeldSubtask.title} · tenggat ${localizeDateText(myHeldSubtask.dueDate, state.lang)}`
                          : `You hold: ${myHeldSubtask.title} · due ${myHeldSubtask.dueDate}`}
                      </span>
                      <StatusDot status={myHeldSubtask.status} lang={state.lang} />
                    </>
                  ) : incomingForMe.length > 0 ? (
                    <>
                      <span className="text-[14px] font-medium">
                        {isId
                          ? `${incomingForMe[0].fromName} mengirim ${incomingForMe[0].subtaskTitle} ke kamu`
                          : `${incomingForMe[0].fromName} sent ${incomingForMe[0].subtaskTitle} to you`}
                      </span>
                      <StatusDot
                        status="handover_pending"
                        lang={state.lang}
                        customLabel={
                          isId
                            ? `Menunggu tinjauanmu (${incomingForMe[0].sentAt})`
                            : `Waiting for your review (${incomingForMe[0].sentAt})`
                        }
                      />
                    </>
                  ) : myPendingSent ? (
                    <>
                      <span className="text-[14px] font-medium">
                        {isId
                          ? `Menunggu ${myPendingSent.pendingToName?.split(" ")[0]} menerima ${myPendingSent.title}`
                          : `Waiting for ${myPendingSent.pendingToName?.split(" ")[0]} to accept ${myPendingSent.title}`}
                      </span>
                      <StatusDot
                        status="handover_pending"
                        lang={state.lang}
                        customLabel={
                          isId
                            ? `Menunggu ${myPendingSent.pendingToName?.split(" ")[0]} (${myPendingSent.updatedAt})`
                            : `Waiting for ${myPendingSent.pendingToName?.split(" ")[0]} (${myPendingSent.updatedAt})`
                        }
                      />
                    </>
                  ) : (
                    <>
                      <span className="text-[14px] font-medium">
                        {myNextWaiting
                          ? isId
                            ? `Belum giliran kamu. Berikutnya: ${myNextWaiting.title} (tenggat ${myNextWaiting.dueDate}).`
                            : `Not your turn yet. Next up: ${myNextWaiting.title} (due ${myNextWaiting.dueDate}).`
                          : isId
                          ? "Semua tugasmu di Team Orion sudah selesai."
                          : "All your tasks in Team Orion are complete."}
                      </span>
                      <StatusDot status="waiting" lang={state.lang} />
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {incomingForMe.length > 0 ? (
                    <Link
                      href="/student/handovers"
                      className="min-h-[34px] px-3.5 inline-flex items-center rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium hover:opacity-90"
                    >
                      {isId ? "Tinjau" : "Review"}
                    </Link>
                  ) : (
                    <Link
                      href="/student/workspace"
                      className="min-h-[34px] px-3.5 inline-flex items-center rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                    >
                      {myHeldSubtask
                        ? isId
                          ? "Buka tugas"
                          : "Open task"
                        : isId
                        ? "Buka ruang kelompok"
                        : "Open workspace"}
                    </Link>
                  )}
                  {myPendingSent?.pendingToName && (
                    <button
                      type="button"
                      onClick={() =>
                        remindMember(
                          myPendingSent.pendingToName!,
                          myPendingSent.title,
                          myPendingSent.pendingToId
                        )
                      }
                      className="min-h-[34px] px-3 inline-flex items-center rounded-xl text-[13px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                    >
                      {isId
                        ? `Ingatkan ${myPendingSent.pendingToName.split(" ")[0]}`
                        : `Remind ${myPendingSent.pendingToName.split(" ")[0]}`}
                    </button>
                  )}
                </div>
              </div>

              <BatonChain subtasks={orionSubtasks} />
            </div>
          </section>

          {/* Groups Table */}
          <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold">
              {isId ? "Kelompok" : "Groups"}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-border dark:border-dark-border h-9 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th className="font-normal pr-4">{isId ? "Kelompok" : "Group"}</th>
                    <th className="font-normal pr-4">{isId ? "Mata kuliah" : "Course"}</th>
                    <th className="font-normal pr-4">{isId ? "Tugas" : "Assignment"}</th>
                    <th className="font-normal pr-4 text-right">{isId ? "Progres" : "Progress"}</th>
                    <th className="font-normal text-right">{isId ? "Aksi" : "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  {state.groups
                    .filter((g) => myGroup && g.id === myGroup.id)
                    .map((g) => (
                      <tr
                        key={g.id}
                        className="border-b border-light-border dark:border-dark-border h-11 hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                      >
                        <td className="pr-4 text-[13px] font-medium">{g.name}</td>
                        <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {g.courseCode}
                        </td>
                        <td className="pr-4 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {g.assignmentTitle}
                        </td>
                        <td className="pr-4 font-mono text-[12px] text-right tabular-nums">
                          <div className="inline-flex items-center gap-2.5 justify-end">
                            <div className="w-16 h-1.5 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden hidden sm:block">
                              <div
                                className="h-full rounded-full bg-baton-amber transition-all duration-500 ease-out"
                                style={{ width: `${orionDonePct}%` }}
                              />
                            </div>
                            <span>{orionDonePct}%</span>
                          </div>
                        </td>
                        <td className="text-right">
                          <Link
                            href="/student/workspace"
                            className="inline-flex items-center gap-1 text-[13px] font-medium text-baton-amber-light dark:text-baton-amber hover:underline"
                          >
                            <span>{isId ? "Buka" : "Open"}</span>
                            <span aria-hidden="true">›</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Activity Column (C6: own group only) */}
        <aside className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold">
            {isId ? "Aktivitas" : "Activity"}
          </h2>
          <div className="divide-y divide-light-border dark:divide-dark-border">
            {myGroupActivities.slice(0, 6).map((act) => {
              const dotColor =
                act.type === "overdue" || act.type === "report"
                  ? "bg-status-overdue"
                  : act.type === "accept"
                  ? "bg-status-done"
                  : act.type === "return"
                  ? "bg-status-returned"
                  : "bg-baton-amber";
              const loc = localizeActivityEvent(act, state.lang);
              return (
                <div key={act.id} className="py-3 flex items-start gap-2.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${dotColor}`}
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <p className="text-[13px]">
                      <span className="font-medium">{loc.actorName}</span>{" "}
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {loc.action}
                      </span>{" "}
                      <span>{loc.target}</span>
                    </p>
                    <span className="font-mono text-[12px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                      {act.groupName} · {localizeRelativeTime(act.timestamp, state.lang)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Join Course Modal */}
      {joinOpen && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm overscroll-contain"
          onClick={() => setJoinOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-[440px] max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border glass-elevated p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">
                {isId ? "Gabung mata kuliah" : "Join a course"}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setJoinOpen(false)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Masukkan kode 6 karakter dari dosen (coba " : "Enter the 6-character code from your lecturer (try "}
              <span className="font-mono text-light-on-surface dark:text-dark-on-surface">
                DB24X7
              </span>{" "}
              {isId ? "atau " : "or "}
              <span className="font-mono text-light-on-surface dark:text-dark-on-surface">
                SE26K9
              </span>
              ).
            </p>
            <form onSubmit={handleJoin} noValidate className="flex flex-col gap-3">
              <input
                autoFocus
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value);
                  if (joinError) setJoinError("");
                }}
                placeholder="e.g. SE26K9"
                className={`h-9 px-3 rounded-lg border font-mono text-[14px] uppercase bg-light-background dark:bg-dark-background focus:outline-none ${
                  joinError
                    ? "border-status-overdue"
                    : "border-light-border dark:border-dark-border"
                }`}
              />
              {joinError && (
                <span className="text-[12px] text-status-overdue">{joinError}</span>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setJoinOpen(false)}
                  className="h-9 px-4 rounded-lg border border-light-border dark:border-dark-border text-[13px]"
                >
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
                >
                  {isId ? "Gabung" : "Join course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
