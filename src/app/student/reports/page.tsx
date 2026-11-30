"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { localizeRelativeTime } from "@/lib/utils";

export default function StudentReportsPage() {
  const { state, currentUser } = useApp();
  const isId = state.lang === "ID";
  const [tab, setTab] = useState<"all" | "open" | "resolved">("all");

  const myReports = state.reports.filter(
    (r) =>
      r.reporterId === currentUser.id ||
      r.reporterName === currentUser.name ||
      r.targetMemberId === currentUser.id ||
      r.targetMemberName === currentUser.name
  );

  const openReports = myReports.filter((r) => r.status === "open");
  const resolvedReports = myReports.filter((r) => r.status === "resolved");
  const visibleReports =
    tab === "open" ? openReports : tab === "resolved" ? resolvedReports : myReports;

  return (
    <AppShell breadcrumb={isId ? "Laporan" : "Reports"}>
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold tracking-tight">
            {isId ? "Laporan & Status Tinjauan Dosen" : "Reports & Lecturer Review"}
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? "Pantau waktu pelaporan, penerimaan dosen, tindakan, dan keputusan dosen secara real-time."
              : "Track when reports were sent, received by the lecturer, reviewed, and decided in real time."}
          </p>
        </div>

        <Link
          href="/student/workspace"
          className="min-h-[36px] px-4 inline-flex items-center rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated self-start sm:self-auto"
        >
          {isId ? "Buka ruang kelompok →" : "Open group workspace →"}
        </Link>
      </section>

      {/* Tabs */}
      <div className="border-b border-light-border dark:border-dark-border flex items-center gap-6">
        {(
          [
            { id: "all", label: isId ? `Semua (${myReports.length})` : `All (${myReports.length})` },
            { id: "open", label: isId ? `Menunggu (${openReports.length})` : `Open (${openReports.length})` },
            { id: "resolved", label: isId ? `Diputuskan (${resolvedReports.length})` : `Decided (${resolvedReports.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors ${
              tab === item.id
                ? "border-baton-amber text-light-on-surface dark:text-dark-on-surface"
                : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visibleReports.length === 0 ? (
        <div className="bento-card rounded-3xl border p-10 text-center flex flex-col items-center gap-2">
          <span className="text-[15px] font-medium">
            {isId ? "Belum ada laporan" : "No reports"}
          </span>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            {isId
              ? "Laporan ketidaktifan yang Anda kirim atau yang ditujukan kepada Anda akan muncul di sini secara real-time."
              : "Inactivity reports you submit or that involve you will appear here in real time."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {visibleReports.map((rep, idx) => {
            const isReporter =
              rep.reporterId === currentUser.id || rep.reporterName === currentUser.name;
            const isTarget =
              rep.targetMemberId === currentUser.id ||
              rep.targetMemberName === currentUser.name;

            const verdictBadge =
              rep.status === "open"
                ? {
                    cls: "border-status-overdue/30 bg-status-overdue/10 text-status-overdue",
                    dot: "bg-status-overdue",
                    label: isId ? "Menunggu keputusan dosen" : "Awaiting lecturer decision",
                  }
                : rep.verdict === "false_alarm"
                ? {
                    cls: "border-status-done/30 bg-status-done/10 text-status-done",
                    dot: "bg-status-done",
                    label: isId
                      ? "Diputuskan: Tidak terbukti / Iseng (Aktif bekerja)"
                      : "Decision: Unfounded (Member active)",
                  }
                : {
                    cls: "border-baton-amber/35 bg-baton-amber/12 text-baton-amber-light dark:text-baton-amber",
                    dot: "bg-baton-amber",
                    label: isId
                      ? "Diputuskan: Terbukti kurang aktif"
                      : "Decision: Confirmed inactive",
                  };

            return (
              <div
                key={rep.id}
                style={{ animationDelay: `${idx * 50}ms` }}
                className="animate-fade-up bento-card rounded-3xl border p-6 flex flex-col gap-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {rep.courseCode} · {rep.groupName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full border border-light-border dark:border-dark-border text-[11px] font-medium">
                        {isReporter
                          ? isId
                            ? "Laporan yang Anda kirim"
                            : "Submitted by you"
                          : isTarget
                          ? isId
                            ? "Laporan terhadap Anda"
                            : "Report about you"
                          : isId
                          ? "Terkait"
                          : "Related"}
                      </span>
                    </div>
                    <h2 className="text-[16px] font-semibold">
                      {isId ? "Anggota dilaporkan:" : "Reported member:"}{" "}
                      {rep.targetMemberName}
                    </h2>
                    <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isReporter
                        ? `${isId ? "Pelapor:" : "Reporter:"} ${rep.reporterName}`
                        : isId
                        ? "Pelapor: Rekan kelompok (Anonim)"
                        : "Reporter: Anonymous teammate"}{" "}
                      · {isId ? "Dosen:" : "Lecturer:"} {rep.lecturerName ?? "Dosen"}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full border text-[12px] font-medium self-start ${verdictBadge.cls}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${verdictBadge.dot}`} />
                    {verdictBadge.label}
                  </span>
                </div>

                {/* Alasan laporan */}
                <p className="text-[13px] p-3 rounded-xl bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border">
                  {rep.reason}
                </p>

                {/* Pelacakan Waktu Real-Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 rounded-2xl border border-light-border dark:border-dark-border bg-light-surface/60 dark:bg-dark-surface/60 text-[12px]">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isId ? "Dilaporkan pukul" : "Reported at"}
                    </span>
                    <span className="font-mono font-medium">
                      {localizeRelativeTime(rep.createdAt, state.lang)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isId ? "Diterima dosen pukul" : "Received by lecturer"}
                    </span>
                    <span className="font-mono font-medium">
                      {localizeRelativeTime(rep.receivedByLecturerAt ?? rep.createdAt, state.lang)}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isId ? "Ditinjau dosen pukul" : "Reviewed by lecturer"}
                    </span>
                    <span className="font-mono font-medium">
                      {rep.lecturerViewedAt
                        ? localizeRelativeTime(rep.lecturerViewedAt, state.lang)
                        : isId
                        ? "Belum dibuka"
                        : "Not opened yet"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isId ? "Keputusan dosen pukul" : "Lecturer decided at"}
                    </span>
                    <span className="font-mono font-medium">
                      {rep.resolvedAt
                        ? localizeRelativeTime(rep.resolvedAt, state.lang)
                        : isId
                        ? "Menunggu"
                        : "Pending"}
                    </span>
                  </div>
                </div>

                {/* Catatan Keputusan Dosen */}
                {rep.lecturerNote && (
                  <div className="p-3 rounded-xl border border-baton-amber/30 bg-baton-amber/[0.06] text-[12px] flex flex-col gap-0.5">
                    <span className="font-semibold text-baton-amber-light dark:text-baton-amber">
                      {isId ? "Catatan / Keputusan Dosen:" : "Lecturer Decision Note:"}
                    </span>
                    <span className="text-light-on-surface dark:text-dark-on-surface">
                      {rep.lecturerNote}
                    </span>
                  </div>
                )}

                {/* Riwayat Kejadian Real-Time */}
                {(rep.timeline?.length ?? 0) > 0 && (
                  <div className="flex flex-col gap-1.5 pt-2 border-t border-light-border dark:border-dark-border">
                    <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isId ? "Riwayat tracking real-time:" : "Real-time audit log:"}
                    </span>
                    <ul className="flex flex-col gap-1 text-[12px]">
                      {rep.timeline?.map((ev) => (
                        <li key={ev.id} className="flex items-start justify-between gap-2">
                          <span>
                            <strong>
                              {!isReporter && ev.actor === rep.reporterName
                                ? isId
                                  ? "Rekan kelompok (Anonim)"
                                  : "Anonymous teammate"
                                : ev.actor}
                            </strong>{" "}
                            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              — {isId ? ev.actionId : ev.actionEn}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary shrink-0">
                            {ev.timestamp}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}

