"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { BatonChain } from "@/components/BatonChain";
import { SelectField } from "@/components/SelectField";
import { useApp } from "@/lib/store";
import {
  computeContribution,
  formatDemoDateFromIso,
  formatHours,
  localizeActivityEvent,
  localizeRelativeTime,
} from "@/lib/utils";

function LecturerGroupDetailContent() {
  const params = useParams<{ id: string }>();
  const {
    state,
    remindMember,
    reassignSubtask,
    resolveReport,
  } = useApp();
  const isId = state.lang === "ID";

  const group =
    state.groups.find((g) => g.id === params?.id) ?? state.groups[0];
  const groupSubtasks = group ? state.subtasks.filter((s) => s.groupId === group.id) : [];
  const contribution = group
    ? computeContribution(group, state.subtasks)
    : { members: [], hasAcceptedWork: false, progressPct: 0 };
  const groupActivities = group
    ? state.activities.filter((a) => a.groupId === group.id)
    : [];
  const openReports = group
    ? state.reports.filter((r) => r.groupId === group.id && r.status === "open")
    : [];

  const [actorFilter, setActorFilter] = useState<string>("all");
  const overdueSubtask = groupSubtasks.find((s) => s.status === "overdue");
  const reassignCandidates = (group?.members ?? []).filter(
    (m) => m.id !== overdueSubtask?.holderId
  );
  const [reassignTargetId, setReassignTargetId] = useState<string>(
    reassignCandidates[0]?.id ?? group?.members[0]?.id ?? ""
  );
  const [reassignDueIso, setReassignDueIso] = useState<string>("2026-12-08");
  const [reassignDueErr, setReassignDueErr] = useState<string>("");
  const [pdfOpen, setPdfOpen] = useState(false);

  const filteredActivities =
    actorFilter === "all"
      ? groupActivities
      : groupActivities.filter((a) => a.actorName === actorFilter);

  if (!group) {
    return (
      <AppShell breadcrumb={isId ? "Detail kelompok" : "Group detail"}>
        <div className="bento-card rounded-3xl border p-10 text-center flex flex-col items-center gap-3">
          <h1 className="text-[18px] font-semibold">
            {isId ? "Belum ada kelompok" : "No groups yet"}
          </h1>
          <Link
            href="/lecturer/assignments"
            className="text-[13px] text-baton-amber-light dark:text-baton-amber hover:underline"
          >
            {isId ? "← Kembali ke Tugas" : "← Back to Assignments"}
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell breadcrumb={`${group.name} · ${group.courseCode}`}>
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <Link
            href="/lecturer/assignments"
            className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline"
          >
            ← {isId ? "Kembali ke daftar tugas" : "Back to assignments"}
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-tight">{group.name}</h1>
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {group.courseCode} · {contribution.progressPct}%
            </span>
          </div>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {group.assignmentTitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPdfOpen(true)}
            className="min-h-[36px] px-4 rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-[13px] font-medium"
          >
            {isId ? "Ekspor PDF" : "Export PDF"}
          </button>
          <button
            type="button"
            onClick={() =>
              remindMember(group.name, group.issueSummary ?? "Progress check")
            }
            className="min-h-[36px] px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
          >
            {isId ? "Kirim pengingat" : "Send reminder"}
          </button>
        </div>
      </section>

      <p className="text-[12px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
        {isId
          ? "Catatan: Dosen hanya dapat meninjau dan tidak dapat mengubah bukti yang diunggah mahasiswa."
          : "Note: Read-only audit view — lecturers cannot alter student-uploaded evidence."}
      </p>

      {/* Read-only Baton Chain */}
      {groupSubtasks.length > 0 && (
        <section className="bento-card rounded-3xl border p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">
              {isId ? "Rantai estafet (hanya-baca)" : "Baton chain (read-only)"}
            </h2>
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {groupSubtasks.filter((s) => s.status === "done").length}/{groupSubtasks.length}{" "}
              {isId ? "selesai" : "done"}
            </span>
          </div>
          <BatonChain subtasks={groupSubtasks} />

          <div className="pt-3 border-t border-light-border dark:border-dark-border flex flex-col gap-2.5">
            <h3 className="text-[13px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Detail pekerjaan & tautan mahasiswa" : "Student deliverables & links"}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {groupSubtasks.map((st) => {
                const links = (st.evidences ?? []).filter((ev) => ev.url || ev.label);
                return (
                  <div
                    key={st.id}
                    className="p-3.5 rounded-2xl border border-light-border dark:border-dark-border bg-light-surface-elevated/40 dark:bg-dark-surface-elevated/40 flex flex-col gap-1.5 text-[12px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[13px]">
                        0{st.order}. {st.title}
                      </span>
                      <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {st.holderName}
                      </span>
                    </div>
                    {st.evidenceLabel && (
                      <div className="text-[12px] font-medium text-light-on-surface dark:text-dark-on-surface">
                        {st.evidenceLabel}
                      </div>
                    )}
                    {st.handoverNote && (
                      <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {st.handoverNote}
                      </p>
                    )}
                    {st.evidenceUrl && !links.some((l) => l.url === st.evidenceUrl) && (
                      <a
                        href={st.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-[12px] text-baton-amber-light dark:text-baton-amber hover:underline break-all"
                      >
                        {st.evidenceUrl}
                      </a>
                    )}
                    {links.map((ev) =>
                      ev.url ? (
                        <a
                          key={ev.id}
                          href={ev.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-[12px] text-baton-amber-light dark:text-baton-amber hover:underline break-all"
                        >
                          {ev.label && ev.label !== ev.url ? `${ev.label} — ${ev.url}` : ev.url}
                        </a>
                      ) : (
                        <span
                          key={ev.id}
                          className="text-[12px] text-light-on-surface dark:text-dark-on-surface"
                        >
                          • {ev.label}
                        </span>
                      )
                    )}
                    {!st.handoverNote && !st.evidenceUrl && links.length === 0 && (
                      <span className="text-[11px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                        {isId ? "Belum ada catatan atau tautan yang dikirim." : "No notes or links submitted yet."}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="flex flex-col gap-6 min-w-0">
          {/* Contribution Table */}
          <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold">
              {isId ? "Tabel kontribusi" : "Contribution breakdown"}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-border dark:border-dark-border h-9 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th className="font-normal pr-4">{isId ? "Anggota" : "Member"}</th>
                    <th className="font-normal pr-4">{isId ? "Peran" : "Role"}</th>
                    <th className="font-normal pr-4 text-right">
                      {isId ? "Serah terima diterima" : "Accepted handovers"}
                    </th>
                    <th className="font-normal pr-4 text-right">{isId ? "Rata-rata tahan" : "Avg hold"}</th>
                    <th className="font-normal text-right">{isId ? "Kontribusi" : "Share"}</th>
                  </tr>
                </thead>
                <tbody>
                  {contribution.members.map((m) => (
                    <tr
                      key={m.id}
                      className="border-b last:border-b-0 border-light-border dark:border-dark-border h-11"
                    >
                      <td className="pr-4 text-[13px] font-medium">{m.name}</td>
                      <td className="pr-4 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {m.roleLabel}
                      </td>
                      <td className="pr-4 text-right font-mono text-[12px] tabular-nums">
                        {m.acceptedHandovers}
                      </td>
                      <td className="pr-4 text-right font-mono text-[12px] tabular-nums">
                        {m.avgHoldHours !== null ? formatHours(m.avgHoldHours, state.lang) : "—"}
                      </td>
                      <td className="text-right font-mono text-[13px] font-semibold tabular-nums">
                        {m.contributionPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Filterable Timeline */}
          <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold">
                {isId ? "Linimasa lengkap" : "Full timeline"}
              </h2>
              <SelectField
                ariaLabel="Filter timeline by member"
                size="sm"
                value={actorFilter}
                onValueChange={setActorFilter}
                options={[
                  { value: "all", label: isId ? "Semua anggota" : "All members" },
                  ...group.members.map((m) => ({ value: m.name, label: m.name })),
                ]}
              />
            </div>

            <div className="divide-y divide-light-border dark:divide-dark-border">
              {filteredActivities.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId ? "Belum ada aktivitas tercatat." : "No recorded activity."}
                </p>
              ) : (
                filteredActivities.map((act) => {
                  const loc = localizeActivityEvent(act, state.lang);
                  return (
                    <div key={act.id} className="py-3 flex items-center justify-between gap-4">
                      <p className="text-[13px]">
                        <span className="font-medium">{loc.actorName}</span>{" "}
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {loc.action}
                        </span>{" "}
                        <span>{loc.target}</span>
                      </p>
                      <span className="font-mono text-[12px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary shrink-0">
                        {localizeRelativeTime(act.timestamp, state.lang)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Open Reports Panel */}
        <aside className="bento-card rounded-3xl border p-6 flex flex-col gap-4">
          <h2 className="text-[15px] font-semibold">
            {isId ? "Laporan terbuka" : "Open reports"} ({openReports.length})
          </h2>

          {openReports.length === 0 ? (
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Tidak ada laporan terbuka." : "No open reports for this group."}
            </p>
          ) : (
            openReports.map((rep) => (
              <div
                key={rep.id}
                className="p-4 rounded-2xl border border-status-overdue/30 bg-status-overdue/[0.04] flex flex-col gap-3"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13px] font-semibold">
                    {rep.targetMemberName}
                  </span>
                  <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isId ? "Dilaporkan oleh" : "Reported by"} {rep.reporterName} ·{" "}
                    {localizeRelativeTime(rep.createdAt, state.lang)}
                  </span>
                </div>
                <p className="text-[12px] leading-5">{rep.reason}</p>

                {overdueSubtask && (
                  <div className="pt-2 border-t border-light-border dark:border-dark-border flex flex-col gap-2.5">
                    <span className="text-[12px] font-medium">
                      {isId ? `Pindahkan "${overdueSubtask.title}" ke:` : `Reassign "${overdueSubtask.title}" to:`}
                    </span>
                    <SelectField
                      ariaLabel="Reassign target member"
                      size="sm"
                      className="w-full"
                      value={reassignTargetId}
                      onValueChange={setReassignTargetId}
                      options={reassignCandidates.map((m) => {
                        const held = groupSubtasks.find(
                          (s) =>
                            s.holderId === m.id &&
                            (s.status === "holding" || s.status === "returned")
                        );
                        const pending = !held
                          ? groupSubtasks.find(
                              (s) => s.holderId === m.id && s.status === "handover_pending"
                            )
                          : undefined;
                        const statusLabel = held
                          ? isId
                            ? ` — memegang ${held.title}`
                            : ` — holding ${held.title}`
                          : pending
                          ? isId
                            ? ` — menunggu ${pending.pendingToName?.split(" ")[0] ?? ""} menerima ${pending.title}`
                            : ` — waiting for ${pending.pendingToName?.split(" ")[0] ?? ""} to accept ${pending.title}`
                          : "";
                        return { value: m.id, label: `${m.name}${statusLabel}` };
                      })}
                    />
                    <div className="flex items-end gap-2">
                      <div className="flex-1 flex flex-col gap-1">
                        <label className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isId ? "Tenggat baru" : "New due date"}
                        </label>
                        <input
                          type="date"
                          min="2026-12-05"
                          max="2026-12-20"
                          value={reassignDueIso}
                          onChange={(e) => {
                            setReassignDueIso(e.target.value);
                            if (reassignDueErr) setReassignDueErr("");
                          }}
                          className="h-8 px-2.5 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[12px] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const match = reassignDueIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
                          if (!match) {
                            setReassignDueErr(
                              isId ? "Masukkan tanggal tenggat yang valid." : "Enter a valid due date."
                            );
                            return;
                          }
                          const y = Number(match[1]);
                          const m = Number(match[2]);
                          const d = Number(match[3]);
                          const parsed = new Date(y, m - 1, d);
                          const isValidCal =
                            y >= 2026 &&
                            y <= 2030 &&
                            parsed.getFullYear() === y &&
                            parsed.getMonth() === m - 1 &&
                            parsed.getDate() === d;
                          if (!isValidCal || reassignDueIso < "2026-12-05") {
                            setReassignDueErr(
                              isId
                                ? "Tenggat baru tidak boleh sebelum 5 Des 2026."
                                : "New due date cannot be before 5 Dec 2026."
                            );
                            return;
                          }
                          if (reassignDueIso > "2026-12-20") {
                            setReassignDueErr(
                              isId
                                ? "Tenggat baru tidak boleh melewati tenggat tugas (20 Des 2026)."
                                : "New due date cannot exceed assignment due date (20 Dec 2026)."
                            );
                            return;
                          }
                          setReassignDueErr("");
                          reassignSubtask(
                            overdueSubtask.id,
                            reassignTargetId,
                            formatDemoDateFromIso(reassignDueIso)
                          );
                        }}
                        className="h-8 px-3 rounded-lg bg-baton-amber text-on-baton-amber text-[12px] font-medium shrink-0"
                      >
                        {isId ? "Pindahkan" : "Reassign"}
                      </button>
                    </div>
                    {reassignDueErr && (
                      <span className="text-[11px] text-status-overdue">{reassignDueErr}</span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      remindMember(rep.targetMemberName, `${group.name} check-in`)
                    }
                    className="h-8 px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px]"
                  >
                    {isId ? "Kirim pengingat" : "Send reminder"}
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveReport(rep.id)}
                    className="h-8 px-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-medium"
                  >
                    {isId ? "Tandai ditangani" : "Mark handled"}
                  </button>
                </div>
              </div>
            ))
          )}
        </aside>
      </div>

      {/* Export Preview Modal (PDF) */}
      {pdfOpen && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm overscroll-contain"
          onClick={() => setPdfOpen(false)}
        >
          <div
            className="animate-modal-pop print-sheet w-full max-w-[560px] max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border glass-elevated p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">
                {isId
                  ? `Pratinjau ekspor — Audit ${group.name} (PDF)`
                  : `Export preview — ${group.name} Audit (PDF)`}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setPdfOpen(false)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>
            <div className="p-5 rounded-xl border border-light-border dark:border-dark-border bg-white text-zinc-900 flex flex-col gap-3 text-[12px]">
              <div className="flex justify-between border-b border-zinc-200 pb-2">
                <strong>AcademiaFlow Audit · {group.courseCode}</strong>
                <span className="font-mono">5 Dec 2026</span>
              </div>
              <div>
                <strong>{group.name}</strong> — {group.assignmentTitle} ({contribution.progressPct}%)
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500">
                    <th className="py-1">{isId ? "Anggota" : "Member"}</th>
                    <th className="py-1 text-right">{isId ? "Serah terima diterima" : "Accepted handovers"}</th>
                    <th className="py-1 text-right">{isId ? "Kontribusi" : "Share"}</th>
                  </tr>
                </thead>
                <tbody>
                  {contribution.members.map((m) => (
                    <tr key={m.id} className="border-b border-zinc-100">
                      <td className="py-1.5">{m.name}</td>
                      <td className="py-1.5 text-right font-mono">{m.acceptedHandovers}</td>
                      <td className="py-1.5 text-right font-mono">{m.contributionPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-[11px] text-zinc-500">
                Formula: sub-tasks accepted by next holder, weighted by scope.
              </p>
            </div>
            <div className="no-print flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPdfOpen(false)}
                className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
              >
                {isId ? "Tutup" : "Close"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
              >
                {isId ? "Cetak / Simpan PDF" : "Print / Save PDF"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function LecturerGroupDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <LecturerGroupDetailContent />
    </Suspense>
  );
}

