"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { Course } from "@/lib/types";

export default function LecturerDashboardPage() {
  const { state, createCourse, remindMember } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [section, setSection] = useState("TI-08-03");
  const [createdCourse, setCreatedCourse] = useState<Course | null>(null);

  const openReports = state.reports.filter((r) => r.status === "open").length;
  const stalledGroups = state.groups.filter((g) => g.health !== "on_track");
  const totalGroupsCount = state.courses.reduce((sum, c) => sum + c.groupCount, 0);
  const onTrackCount = Math.max(0, totalGroupsCount - stalledGroups.length);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCreateOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) return;
    const c = createCourse({ title, code, section });
    setCreatedCourse(c);
    setTitle("");
    setCode("");
  };

  return (
    <AppShell breadcrumb="Dashboard">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold tracking-tight">Dashboard</h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Thursday, 5 Dec 2026
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCreatedCourse(null);
              setCreateOpen(true);
            }}
            className="min-h-[36px] px-4 rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
          >
            New course
          </button>
          <Link
            href="/lecturer/assignments/new"
            className="min-h-[36px] px-4 inline-flex items-center rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium hover:opacity-90"
          >
            New group assignment
          </Link>
        </div>
      </section>

      {/* 4 Bento KPI Stat Cards */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Active assignments
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 4h10M3 8h10M3 12h6" strokeLinecap="round" />
              </svg>
            </span>
          </div>
          <span className="text-[32px] font-bold tracking-tight tabular-nums leading-none">
            {state.assignments.length}
          </span>
        </div>
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Groups on track
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-status-done">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <span className="text-[32px] font-bold tracking-tight tabular-nums leading-none">
            {onTrackCount} <span className="text-[18px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">/ {totalGroupsCount}</span>
          </span>
        </div>
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Stalled
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-status-overdue">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="8" cy="8" r="5.5" />
                <path d="M8 5v3.5M8 10.8v.2" strokeLinecap="round" />
              </svg>
            </span>
          </div>
          <span className="text-[32px] font-bold tracking-tight text-status-overdue tabular-nums leading-none">
            {stalledGroups.length}
          </span>
        </div>
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Open reports
            </span>
            <span className="w-8 h-8 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-center text-baton-amber-light dark:text-baton-amber">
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
        <h2 className="text-[15px] font-semibold">Needs attention</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border dark:border-dark-border h-9 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="font-normal pr-4">Group</th>
                <th className="font-normal pr-4">Course</th>
                <th className="font-normal pr-4">Issue</th>
                <th className="font-normal pr-4">Since</th>
                <th className="font-normal text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stalledGroups.map((g) => (
                <tr
                  key={g.id}
                  className="border-b border-light-border dark:border-dark-border h-11 hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                >
                  <td className="pr-4 text-[13px] font-medium">{g.name}</td>
                  <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {g.courseCode}
                  </td>
                  <td className="pr-4 text-[13px]">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[12px] ${
                        g.health === "overdue"
                          ? "bg-status-overdue/12 text-status-overdue border-status-overdue/30"
                          : "bg-baton-amber/12 text-baton-amber-light dark:text-baton-amber border-baton-amber/30"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          g.health === "overdue" ? "bg-status-overdue" : "bg-baton-amber"
                        }`}
                      />
                      <span>{g.issueSummary}</span>
                    </span>
                  </td>
                  <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {g.issueSince}
                  </td>
                  <td className="text-right">
                    <div className="inline-flex items-center gap-4">
                      <Link
                        href={`/lecturer/courses?course=${g.courseId}`}
                        className="text-[13px] font-medium hover:underline"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          remindMember(g.name, g.issueSummary ?? "overdue sub-task")
                        }
                        className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                      >
                        Remind
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom 2 Bento Columns: Courses + Recent Handovers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold">Courses</h2>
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
        </section>

        <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold">Recent handovers</h2>
          <div className="divide-y divide-light-border dark:divide-dark-border">
            {state.activities.slice(0, 4).map((act) => (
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
        </section>
      </div>

      {/* Create Course Modal */}
      {createOpen && (
        <div
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-[460px] rounded-2xl border glass-elevated p-6 flex flex-col gap-4"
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
                  Share this join code with your students so they can enroll in{" "}
                  <strong className="text-light-on-surface dark:text-dark-on-surface">
                    {createdCourse.title}
                  </strong>
                  .
                </p>
                <div className="p-4 rounded-lg border border-light-border dark:border-dark-border bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-between">
                  <span className="font-mono text-[20px] font-semibold tracking-wider text-baton-amber-light dark:text-baton-amber">
                    {createdCourse.joinCode}
                  </span>
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {createdCourse.code} · {createdCourse.section}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-medium">Course title</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Distributed Systems"
                    className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-medium">Course code</label>
                    <input
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="IF3250"
                      className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[13px] uppercase"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-medium">Class / Section</label>
                    <input
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[13px] uppercase"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="h-9 px-4 rounded-lg border border-light-border dark:border-dark-border text-[13px]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
                  >
                    Create course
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

