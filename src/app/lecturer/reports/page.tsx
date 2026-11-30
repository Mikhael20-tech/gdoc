"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { localizeActivityEvent, localizeRelativeTime } from "@/lib/utils";

export default function LecturerReportsPage() {
  const {
    state,
    resolveReport,
    updateReportNote,
    remindMember,
    reassignSubtask,
  } = useApp();
  const isId = state.lang === "ID";
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const openReports = state.reports.filter((r) => r.status === "open");
  const resolvedReports = state.reports.filter((r) => r.status === "resolved");

  return (
    <AppShell breadcrumb={isId ? "Kotak laporan" : "Reports inbox"}>
      <section className="flex flex-col gap-1 pb-4 border-b border-light-border dark:border-dark-border">
        <h1 className="text-[24px] font-semibold tracking-tight">
          {isId ? "Kotak laporan" : "Reports inbox"}
        </h1>
        <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isId
            ? "Laporan anggota tidak aktif dari mahasiswa, lengkap dengan fakta dan log aktivitas. Identitas pelapor hanya terlihat oleh dosen."
            : "Inactive-member reports submitted by students, paired with handover logs. Reporter identity is visible only to the lecturer."}
        </p>
      </section>

      {/* Open / Handled Tabs (D3) */}
      <div className="border-b border-light-border dark:border-dark-border flex items-center gap-6">
        <button
          type="button"
          onClick={() => setTab("open")}
          className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors ${
            tab === "open"
              ? "border-baton-amber text-light-on-surface dark:text-dark-on-surface"
              : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant"
          }`}
        >
          {isId ? `Terbuka (${openReports.length})` : `Open (${openReports.length})`}
        </button>
        <button
          type="button"
          onClick={() => setTab("resolved")}
          className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors ${
            tab === "resolved"
              ? "border-baton-amber text-light-on-surface dark:text-dark-on-surface"
              : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant"
          }`}
        >
          {isId ? `Ditangani (${resolvedReports.length})` : `Handled (${resolvedReports.length})`}
        </button>
      </div>

      {tab === "open" ? (
        openReports.length === 0 ? (
          <div className="bento-card rounded-3xl border p-10 text-center flex flex-col items-center gap-2">
            <span className="text-[15px] font-medium">
              {isId ? "Semua laporan sudah ditangani" : "Inbox zero"}
            </span>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
              {isId
                ? "Tidak ada laporan anggota tidak aktif yang masih terbuka."
                : "There are no open inactive-member reports across your courses."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {openReports.map((rep, idx) => {
              const group = state.groups.find((g) => g.id === rep.groupId);
              const targetSubtask = state.subtasks.find(
                (s) => s.groupId === rep.groupId && s.holderName === rep.targetMemberName
              );
              const memberLogs = state.activities.filter(
                (a) =>
                  a.groupId === rep.groupId &&
                  (a.actorName === rep.targetMemberName ||
                    a.target.includes(rep.targetMemberName))
              );
              const noteVal = noteDrafts[rep.id] ?? rep.lecturerNote ?? "";

              return (
                <div
                  key={rep.id}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className="animate-fade-up bento-card rounded-3xl border p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {rep.courseCode} · {rep.groupName} · {localizeRelativeTime(rep.createdAt, state.lang)}
                      </span>
                      <h2 className="text-[16px] font-semibold">
                        {isId ? "Anggota dilaporkan:" : "Reported member:"}{" "}
                        {rep.targetMemberName}
                      </h2>
                      <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isId ? "Dilaporkan oleh" : "Submitted by"} {rep.reporterName}{" "}
                        <span className="text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                          ({isId ? "hanya terlihat oleh dosen" : "lecturer-only"})
                        </span>
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border border-status-overdue/30 bg-status-overdue/10 text-[12px] text-status-overdue self-start">
                      <span className="w-1.5 h-1.5 rounded-full bg-status-overdue" />
                      {isId ? "Terbuka" : "Open"}
                    </span>
                  </div>

                  {/* Auto-facts */}
                  {targetSubtask && (
                    <div className="p-3 rounded-xl border border-status-overdue/25 bg-status-overdue/[0.04] text-[12px] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>{isId ? "Fakta otomatis:" : "Auto-facts:"}</strong>{" "}
                        {isId ? "Memegang" : "Holding"} {targetSubtask.title} ·{" "}
                        {targetSubtask.updatedAt}
                      </span>
                      <Link
                        href={`/lecturer/groups/${rep.groupId}`}
                        className="font-medium text-baton-amber-light dark:text-baton-amber hover:underline"
                      >
                        {isId ? "Buka kelompok ›" : "Open group ›"}
                      </Link>
                    </div>
                  )}

                  <p className="text-[13px] p-3 rounded-xl bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border">
                    {rep.reason}
                  </p>

                  {/* Activity log snippet */}
                  {memberLogs.length > 0 && (
                    <div className="flex flex-col gap-1 text-[12px]">
                      <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isId ? "Log aktivitas terkait:" : "Related activity log:"}
                      </span>
                      {memberLogs.slice(0, 3).map((l) => {
                        const loc = localizeActivityEvent(l, state.lang);
                        return (
                          <span
                            key={l.id}
                            className="font-mono text-[11px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary"
                          >
                            • {localizeRelativeTime(l.timestamp, state.lang)} — {loc.actorName} {loc.action} {loc.target}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Lecturer private note */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      value={noteVal}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [rep.id]: e.target.value }))
                      }
                      placeholder={
                        isId
                          ? "Catatan pribadi dosen (hanya Anda yang melihat)..."
                          : "Lecturer private note (only you see this)..."
                      }
                      className="flex-1 h-9 px-3 rounded-xl border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => updateReportNote(rep.id, noteVal)}
                      className="h-9 px-3 rounded-xl border border-light-border dark:border-dark-border text-[12px]"
                    >
                      {isId ? "Simpan catatan" : "Save note"}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => resolveReport(rep.id, noteVal)}
                      className="h-9 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
                    >
                      {isId ? "Tandai ditangani" : "Mark handled"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        remindMember(rep.targetMemberName, `${rep.groupName} check-in`)
                      }
                      className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
                    >
                      {isId ? "Kirim pengingat" : "Send reminder"}
                    </button>
                    {targetSubtask && group && group.members[0] && (
                      <button
                        type="button"
                        onClick={() => {
                          const fallback = group.members.find(
                            (m) => m.name !== rep.targetMemberName
                          );
                          if (fallback) reassignSubtask(targetSubtask.id, fallback.id);
                        }}
                        className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
                      >
                        {isId ? "Pindahkan sub-tugas" : "Reassign sub-task"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : resolvedReports.length === 0 ? (
        <div className="bento-card rounded-3xl border p-10 text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isId ? "Belum ada laporan yang ditangani." : "No handled reports yet."}
        </div>
      ) : (
        <div className="bento-card rounded-3xl border p-6 divide-y divide-light-border dark:divide-dark-border">
          {resolvedReports.map((r) => (
            <div key={r.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium">
                  {r.targetMemberName} ({r.groupName} · {r.courseCode})
                </span>
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {r.reason}
                </span>
                {r.lecturerNote && (
                  <span className="text-[12px] text-baton-amber-light dark:text-baton-amber">
                    {isId ? "Catatan dosen:" : "Note:"} {r.lecturerNote}
                  </span>
                )}
              </div>
              <span className="text-[12px] text-status-done font-medium shrink-0">
                {isId ? "Ditangani" : "Handled"}
              </span>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
