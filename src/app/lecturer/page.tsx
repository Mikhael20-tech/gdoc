"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { SelectField } from "@/components/SelectField";
import { useApp } from "@/lib/store";
import { Course } from "@/lib/types";
import {
  localizeActivityEvent,
  localizeDateText,
  localizeGroupIssue,
  localizeRelativeTime,
} from "@/lib/utils";

export default function LecturerDashboardPage() {
  const { state, createCourse, remindMember, showToast } = useApp();
  const isId = state.lang === "ID";
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [section, setSection] = useState("TI-08-03");
  const [semester, setSemester] = useState("Ganjil 2026/2027");
  const [createError, setCreateError] = useState("");
  const [createdCourse, setCreatedCourse] = useState<Course | null>(null);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    state.courses[0]?.id ?? ""
  );
  const selectedCourse =
    state.courses.find((c) => c.id === selectedCourseId) ?? state.courses[0];
  const courseGroups = selectedCourse
    ? state.groups.filter((g) => g.courseId === selectedCourse.id)
    : [];
  const openReports = selectedCourse
    ? state.reports.filter(
        (r) => r.status === "open" && r.courseCode === selectedCourse.code
      ).length
    : state.reports.filter((r) => r.status === "open").length;
  const attentionGroups = courseGroups.filter((g) => g.health !== "on_track");
  const stalledOnlyCount = courseGroups.filter((g) => g.health === "stalled").length;
  const overdueOnlyCount = courseGroups.filter((g) => g.health === "overdue").length;
  const onTrackCount = courseGroups.filter((g) => g.health === "on_track").length;
  const totalGroupsCount = courseGroups.length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCreateOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) {
      setCreateError(
        isId
          ? "Nama dan kode mata kuliah wajib diisi."
          : "Course title and code are required."
      );
      return;
    }
    const c = createCourse({ title, code, section, semester });
    setCreatedCourse(c);
    setCreateError("");
    setTitle("");
    setCode("");
  };

  return (
    <AppShell breadcrumb="Dashboard">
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

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCreatedCourse(null);
              setCreateError("");
              setCreateOpen(true);
            }}
            className="min-h-[36px] px-4 rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
          >
            {isId ? "Mata kuliah baru" : "New course"}
          </button>
          <Link
            href="/lecturer/assignments/new"
            className="min-h-[36px] px-4 inline-flex items-center rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium hover:opacity-90"
          >
            {isId ? "Tugas kelompok baru" : "New group assignment"}
          </Link>
        </div>
      </section>

      {/* Course Selector for KPI & Needs Attention (Tugas 4, Option A) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {selectedCourse ? (
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Filter mata kuliah:" : "Course filter:"}
            </span>
            <SelectField
              ariaLabel="Course filter"
              size="sm"
              value={selectedCourse.id}
              onValueChange={setSelectedCourseId}
              options={state.courses.map((c) => ({
                value: c.id,
                label: `${c.code} · ${c.title}`,
              }))}
            />
          </div>
        ) : (
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId ? "Belum ada mata kuliah terdaftar." : "No courses created yet."}
          </span>
        )}
        <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {selectedCourse?.studentCount ?? 0} {isId ? "mahasiswa" : "students"} ·{" "}
          {totalGroupsCount} {isId ? "kelompok" : "groups"}
        </span>
      </div>

      {/* 4 Bento KPI Stat Cards (C5: On track + Stalled + Overdue = Total) */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Kelompok lancar" : "On track"}
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-status-done">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <span className="text-[32px] font-bold tracking-tight tabular-nums leading-none">
            {onTrackCount}{" "}
            <span className="text-[16px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              / {totalGroupsCount}
            </span>
          </span>
        </div>
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Kelompok macet" : "Stalled"}
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-baton-amber-light dark:text-baton-amber">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="8" r="5.5" />
                <path d="M8 5v3" strokeLinecap="round" />
              </svg>
            </span>
          </div>
          <span className="text-[32px] font-bold tracking-tight text-baton-amber-light dark:text-baton-amber tabular-nums leading-none">
            {stalledOnlyCount}
          </span>
        </div>
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Terlambat" : "Overdue"}
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-status-overdue">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="8" r="5.5" />
                <path d="M8 5v3.5M8 10.8v.2" strokeLinecap="round" />
              </svg>
            </span>
          </div>
          <span className="text-[32px] font-bold tracking-tight text-status-overdue tabular-nums leading-none">
            {overdueOnlyCount}
          </span>
        </div>
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Laporan terbuka" : "Open reports"}
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 3.5h10v7H6l-3 2.5V3.5z" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <span className="text-[32px] font-bold tracking-tight tabular-nums leading-none">
            {openReports}
          </span>
        </div>
      </section>

      {/* Needs attention */}
      <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">
            {isId ? "Perlu perhatian" : "Needs attention"}
          </h2>
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {selectedCourse
              ? `${selectedCourse.code} · ${selectedCourse.title}`
              : isId
              ? "Belum ada mata kuliah"
              : "No courses yet"}
          </span>
        </div>
        {!selectedCourse ? (
          <div className="py-8 text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? "Buat mata kuliah baru untuk mulai memantau status kelompok mahasiswa."
              : "Create a course to start monitoring student group health."}
          </div>
        ) : attentionGroups.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? "Semua kelompok di mata kuliah ini berjalan lancar."
              : "All groups in this course are on track."}
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border dark:border-dark-border h-9 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="font-normal pr-4">{isId ? "Kelompok" : "Group"}</th>
                <th className="font-normal pr-4">{isId ? "Mata kuliah" : "Course"}</th>
                <th className="font-normal pr-4">{isId ? "Masalah" : "Issue"}</th>
                <th className="font-normal pr-4">{isId ? "Sejak" : "Since"}</th>
                <th className="font-normal text-right">{isId ? "Aksi" : "Actions"}</th>
              </tr>
            </thead>
            <tbody>
              {attentionGroups.map((g) => (
                <tr
                  key={g.id}
                  className="border-b last:border-b-0 border-light-border dark:border-dark-border h-13 hover:bg-light-surface-elevated/60 dark:hover:bg-dark-surface-elevated/60 transition-colors"
                >
                  <td className="pr-4 text-[13px] font-medium whitespace-nowrap">{g.name}</td>
                  <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                    {g.courseCode}
                  </td>
                  <td className="pr-4 text-[13px] whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[12px] ${
                        g.health === "overdue"
                          ? "bg-status-overdue/12 text-status-overdue border-status-overdue/30"
                          : "bg-baton-amber/12 text-baton-amber-light dark:text-baton-amber border-baton-amber/30"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          g.health === "overdue" ? "bg-status-overdue" : "bg-baton-amber"
                        }`}
                      />
                      <span>{localizeGroupIssue(g.issueSummary, state.lang)}</span>
                    </span>
                  </td>
                  <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                    {localizeDateText(g.issueSince ?? "", state.lang)}
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/lecturer/groups/${g.id}`}
                        className="h-7 px-2.5 inline-flex items-center rounded-lg text-[12px] font-medium text-baton-amber-light dark:text-baton-amber hover:bg-baton-amber/10"
                      >
                        {isId ? "Lihat ›" : "View ›"}
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          remindMember(g.name, g.issueSummary ?? "overdue sub-task")
                        }
                        className="h-7 px-2.5 inline-flex items-center rounded-lg border border-light-border dark:border-dark-border text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                      >
                        {isId ? "Ingatkan" : "Remind"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </section>

      {/* Bottom 2 Bento Columns: Courses + Recent Handovers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold">
            {isId ? "Mata kuliah" : "Courses"}
          </h2>
          {state.courses.length === 0 ? (
            <div className="py-6 flex flex-col items-start gap-3">
              <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isId
                  ? "Belum ada mata kuliah. Klik \"Mata kuliah baru\" untuk membuat kelas dan membagikan kode bergabung."
                  : "No courses yet. Click \"New course\" to create a class and share its join code."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setCreatedCourse(null);
                  setCreateError("");
                  setCreateOpen(true);
                }}
                className="min-h-[34px] px-3.5 rounded-xl border border-light-border dark:border-dark-border text-[12px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
              >
                {isId ? "+ Mata kuliah baru" : "+ New course"}
              </button>
            </div>
          ) : (
          <ul className="divide-y divide-light-border dark:divide-dark-border">
            {state.courses.map((c) => (
              <li
                key={c.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <Link
                  href={`/lecturer/courses?course=${c.id}`}
                  className="flex flex-col gap-0.5 hover:underline"
                >
                  <span className="text-[14px] font-medium">
                    {c.title}{" "}
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {c.code} · {c.section}
                    </span>
                  </span>
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {c.studentCount} students · {c.groupCount} groups · Code:{" "}
                    {c.joinCode}
                  </span>
                </Link>
                <Link
                  href={`/lecturer/courses?course=${c.id}`}
                  className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                >
                  →
                </Link>
              </li>
            ))}
          </ul>
          )}
        </section>

        <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold">
            {isId ? "Aktivitas terbaru" : "Recent activity"}
          </h2>
          {state.activities.length === 0 ? (
            <p className="py-6 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? "Belum ada aktivitas terbaru." : "No recent activity yet."}
            </p>
          ) : (
          <div className="divide-y divide-light-border dark:divide-dark-border">
            {state.activities.slice(0, 4).map((act) => {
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
            })}
          </div>
          )}
        </section>
      </div>

      {/* Create Course Modal */}
      {createOpen && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm overscroll-contain"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-[460px] max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border glass-elevated p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">
                {createdCourse ? "Course created" : "Create a course"}
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>

            {createdCourse ? (
              <div className="flex flex-col gap-4">
                <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId
                    ? "Bagikan kode kelas ini agar mahasiswa bisa bergabung ke "
                    : "Share this join code with your students so they can enroll in "}
                  <strong className="text-light-on-surface dark:text-dark-on-surface">
                    {createdCourse.title}
                  </strong>
                  .
                </p>
                <div className="p-4 rounded-xl border border-light-border dark:border-dark-border bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-between">
                  <span className="font-mono text-[22px] font-bold tracking-wider text-baton-amber-light dark:text-baton-amber">
                    {createdCourse.joinCode}
                  </span>
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {createdCourse.code} · {createdCourse.section}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(createdCourse.joinCode);
                      showToast(
                        isId
                          ? `Kode ${createdCourse.joinCode} disalin`
                          : `Copied code ${createdCourse.joinCode}`
                      );
                    }}
                    className="h-9 rounded-xl border border-light-border dark:border-dark-border text-[12px] font-medium"
                  >
                    {isId ? "Salin kode" : "Copy code"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${window.location.origin}/student/courses?code=${createdCourse.joinCode}`
                      );
                      showToast(
                        isId ? "Link undangan disalin" : "Invite link copied"
                      );
                    }}
                    className="h-9 rounded-xl border border-light-border dark:border-dark-border text-[12px] font-medium"
                  >
                    {isId ? "Salin link undangan" : "Copy invite link"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-9 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
                >
                  {isId ? "Selesai" : "Done"}
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreate} noValidate className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-medium">
                    {isId ? "Nama mata kuliah" : "Course title"}
                  </label>
                  <input
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (createError) setCreateError("");
                    }}
                    placeholder="e.g. Distributed Systems"
                    className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-medium">
                      {isId ? "Kode mata kuliah" : "Course code"}
                    </label>
                    <input
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value);
                        if (createError) setCreateError("");
                      }}
                      placeholder="IF3250"
                      className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[13px] uppercase"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-medium">
                      {isId ? "Kelas / Seksi" : "Class / Section"}
                    </label>
                    <input
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[13px] uppercase"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-medium">Semester</label>
                  <input
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    placeholder="Ganjil 2026/2027"
                    className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                  />
                </div>
                {createError && (
                  <span className="text-[12px] text-status-overdue">{createError}</span>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
                  >
                    {isId ? "Batal" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
                  >
                    {isId ? "Buat kelas" : "Create course"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

