"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { localizeDateText, localizeGroupIssue } from "@/lib/utils";

export default function LecturerAssignmentsPage() {
  const router = useRouter();
  const { state, updateAssignment, deleteAssignment } = useApp();
  const isId = state.lang === "ID";

  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>(
    state.assignments[0]?.id ?? ""
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editError, setEditError] = useState("");
  const [filter, setFilter] = useState<
    "all" | "on_track" | "stalled" | "overdue" | "reports"
  >("all");

  const activeAssignment =
    state.assignments.find((a) => a.id === selectedAssignmentId) ??
    state.assignments[0];

  const assignmentGroups = state.groups.filter(
    (g) => g.assignmentId === activeAssignment?.id || g.courseId === activeAssignment?.courseId
  );

  const filteredGroups = assignmentGroups.filter((g) => {
    if (filter === "all") return true;
    if (filter === "reports") {
      return state.reports.some((r) => r.groupId === g.id && r.status === "open");
    }
    return g.health === filter;
  });

  return (
    <AppShell breadcrumb={isId ? "Tugas kelompok" : "Assignments"}>
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold tracking-tight">
            {isId ? "Tugas kelompok" : "Assignments"}
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? "Pantau seluruh tugas dan kesehatan setiap kelompok dalam satu tampilan."
              : "Monitor all assignments and inspect group relay health across your courses."}
          </p>
        </div>

        <Link
          href="/lecturer/assignments/new"
          className="min-h-[36px] px-4 inline-flex items-center rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium hover:opacity-90 self-start sm:self-auto"
        >
          {isId ? "+ Tugas kelompok baru" : "+ New group assignment"}
        </Link>
      </section>

      {/* Assignment Selector Cards */}
      {state.assignments.length === 0 ? (
        <section className="bento-card rounded-3xl border p-10 text-center flex flex-col items-center gap-3">
          <h2 className="text-[16px] font-semibold">
            {isId ? "Belum ada tugas kelompok" : "No group assignments yet"}
          </h2>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            {isId
              ? "Buat mata kuliah terlebih dahulu lalu publikasikan tugas kelompok baru untuk mulai melacak rantai estafet mahasiswa."
              : "Create a course first and publish a new group assignment to start tracking student relay chains."}
          </p>
          <Link
            href="/lecturer/assignments/new"
            className="mt-1 min-h-[36px] px-4 inline-flex items-center rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium hover:opacity-90"
          >
            {isId ? "+ Tugas kelompok baru" : "+ New group assignment"}
          </Link>
        </section>
      ) : (
      <>
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.assignments.map((a) => {
          const groupsForA = state.groups.filter(
            (g) => g.assignmentId === a.id || g.courseId === a.courseId
          );
          const onTrack = groupsForA.filter((g) => g.health === "on_track").length;
          const stalled = groupsForA.filter((g) => g.health === "stalled").length;
          const overdue = groupsForA.filter((g) => g.health === "overdue").length;
          const openReps = state.reports.filter(
            (r) =>
              r.status === "open" &&
              groupsForA.some((g) => g.id === r.groupId)
          ).length;
          const selected = a.id === activeAssignment?.id;
          const confirming = confirmDeleteId === a.id;

          return (
            <div
              key={a.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedAssignmentId(a.id);
                if (confirmDeleteId && confirmDeleteId !== a.id) setConfirmDeleteId(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedAssignmentId(a.id);
                }
              }}
              className={`bento-card glass-card-hover rounded-3xl border p-5 text-left flex flex-col gap-2 cursor-pointer ${
                selected ? "border-baton-amber ring-1 ring-baton-amber/30" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] text-baton-amber-light dark:text-baton-amber">
                  {a.courseCode}
                </span>
                <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId ? "Tenggat" : "Due"} {localizeDateText(a.dueDate, state.lang)}
                </span>
              </div>
              <h2 className="text-[15px] font-semibold">{a.title}</h2>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    {groupsForA.length > 0
                      ? isId
                        ? `${onTrack} lancar · ${stalled} macet · ${overdue} terlambat`
                        : `${onTrack} on track · ${stalled} stalled · ${overdue} overdue`
                      : `${a.groupCount} ${isId ? "kelompok" : "groups"}`}
                  </span>
                  {openReps > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-status-overdue/12 text-status-overdue font-medium">
                      {openReps} {isId ? "laporan" : "open report"}
                    </span>
                  )}
                </div>

                <div
                  className="flex items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {confirming ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          deleteAssignment(a.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-status-overdue text-white text-[11px] font-medium hover:opacity-90"
                      >
                        {isId ? "Ya, hapus" : "Confirm"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg border border-light-border dark:border-dark-border text-[11px] hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                      >
                        {isId ? "Batal" : "Cancel"}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(a.id);
                          setEditTitle(a.title);
                          setEditDesc(a.description);
                          setEditDueDate(a.dueDate.slice(0, 10));
                          setEditError("");
                        }}
                        className="px-2.5 py-1 rounded-lg border border-light-border dark:border-dark-border text-[11px] hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                      >
                        {isId ? "Ubah" : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(a.id)}
                        className="px-2.5 py-1 rounded-lg border border-light-border dark:border-dark-border text-[11px] text-status-overdue hover:bg-status-overdue/10"
                      >
                        {isId ? "Hapus" : "Delete"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Assignment Overview: All Groups Table */}
      <section className="bento-card rounded-3xl border p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold">
              {activeAssignment?.title}
            </h2>
            <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {assignmentGroups.length} {isId ? "kelompok terdaftar" : "groups tracked"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: isId ? "Semua" : "All" },
                { id: "on_track", label: isId ? "Lancar" : "On track" },
                { id: "stalled", label: isId ? "Macet" : "Stalled" },
                { id: "overdue", label: isId ? "Terlambat" : "Overdue" },
                { id: "reports", label: isId ? "Ada laporan" : "Has reports" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`h-8 px-3 rounded-xl border text-[12px] ${
                  filter === f.id
                    ? "border-baton-amber bg-baton-amber/10 text-baton-amber-light dark:text-baton-amber font-medium"
                    : "border-light-border dark:border-dark-border text-light-on-surface-variant dark:text-dark-on-surface-variant"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredGroups.length === 0 ? (
          <div className="py-10 text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? "Tidak ada kelompok yang cocok dengan filter ini."
              : "No groups match this filter."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-border dark:border-dark-border h-9 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th className="font-normal pr-4">{isId ? "Kelompok" : "Group"}</th>
                  <th className="font-normal pr-4">{isId ? "Anggota" : "Members"}</th>
                  <th className="font-normal pr-4">{isId ? "Progres" : "Progress"}</th>
                  <th className="font-normal pr-4">Status</th>
                  <th className="font-normal pr-4 text-right">{isId ? "Laporan" : "Reports"}</th>
                  <th className="font-normal text-right">{isId ? "Aksi" : "Action"}</th>
                </tr>
              </thead>
              <tbody>
                {filteredGroups.map((g) => {
                  const gReports = state.reports.filter(
                    (r) => r.groupId === g.id && r.status === "open"
                  ).length;

                  return (
                    <tr
                      key={g.id}
                      onClick={() => router.push(`/lecturer/groups/${g.id}`)}
                      className="border-b last:border-b-0 border-light-border dark:border-dark-border h-12 hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated cursor-pointer"
                    >
                      <td className="pr-4 text-[13px] font-medium">{g.name}</td>
                      <td className="pr-4 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {g.members.map((m) => m.name.split(" ")[0]).join(", ")}
                      </td>
                      <td className="pr-4 font-mono text-[12px] tabular-nums">
                        <div className="inline-flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden hidden sm:block">
                            <div
                              className="h-full rounded-full bg-baton-amber transition-all duration-500"
                              style={{ width: `${g.progressPct}%` }}
                            />
                          </div>
                          <span>{g.progressPct}%</span>
                        </div>
                      </td>
                      <td className="pr-4 text-[12px]">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border ${
                            g.health === "overdue"
                              ? "bg-status-overdue/12 text-status-overdue border-status-overdue/30"
                              : g.health === "stalled"
                              ? "bg-baton-amber/12 text-baton-amber-light dark:text-baton-amber border-baton-amber/30"
                              : "bg-status-done/12 text-status-done border-status-done/30"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              g.health === "overdue"
                                ? "bg-status-overdue"
                                : g.health === "stalled"
                                ? "bg-baton-amber"
                                : "bg-status-done"
                            }`}
                          />
                          <span>{localizeGroupIssue(g.issueSummary, state.lang)}</span>
                        </span>
                      </td>
                      <td className="pr-4 text-right font-mono text-[12px]">
                        {gReports > 0 ? (
                          <span className="text-status-overdue font-medium">{gReports}</span>
                        ) : (
                          "0"
                        )}
                      </td>
                      <td
                        className="text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Link
                          href={`/lecturer/groups/${g.id}`}
                          className="text-[13px] font-medium text-baton-amber-light dark:text-baton-amber hover:underline"
                        >
                          {isId ? "Detail ›" : "Inspect ›"}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </>
      )}

      {/* Edit Assignment Modal */}
      {editingId && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm overscroll-contain"
          onClick={() => setEditingId(null)}
        >
          <div
            className="animate-modal-pop w-full max-w-[480px] max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border glass-elevated p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">
                {isId ? "Ubah tugas kelompok" : "Edit assignment"}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditingId(null)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editTitle.trim()) {
                  setEditError(
                    isId ? "Judul tugas wajib diisi." : "Assignment title is required."
                  );
                  return;
                }
                updateAssignment(editingId, {
                  title: editTitle,
                  description: editDesc,
                  dueDate: editDueDate ? `${editDueDate} · 23:59` : "",
                });
                setEditingId(null);
              }}
              noValidate
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Judul tugas" : "Assignment title"}
                </label>
                <input
                  value={editTitle}
                  onChange={(e) => {
                    setEditTitle(e.target.value);
                    if (editError) setEditError("");
                  }}
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Tanggal tenggat" : "Due date"}
                </label>
                <input
                  type="date"
                  value={/^\d{4}-\d{2}-\d{2}$/.test(editDueDate) ? editDueDate : ""}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[13px]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Deskripsi" : "Brief / description"}
                </label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="p-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                />
              </div>
              {editError && (
                <span className="text-[12px] text-status-overdue">{editError}</span>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
                >
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
                >
                  {isId ? "Simpan" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

