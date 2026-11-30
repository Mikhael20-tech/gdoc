"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { BatonChain } from "@/components/BatonChain";
import { SelectField } from "@/components/SelectField";
import { useApp } from "@/lib/store";
import { Group } from "@/lib/types";
import { computeContribution, localizeGroupIssue } from "@/lib/utils";

function LecturerCoursesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, remindMember, deleteCourse } = useApp();
  const isId = state.lang === "ID";
  const [tab, setTab] = useState<"groups" | "students">("groups");
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [confirmDeleteCourse, setConfirmDeleteCourse] = useState(false);

  const courseParam = searchParams.get("course");
  const course =
    state.courses.find((c) => c.id === courseParam) ?? state.courses[0];
  const courseGroups = course
    ? state.groups.filter((g) => g.courseId === course.id)
    : [];
  const courseStudents = courseGroups.flatMap((g) =>
    g.members.map((m) => ({ ...m, groupName: g.name }))
  );
  const selectedGroupSubtasks = selectedGroup
    ? state.subtasks.filter((s) => s.groupId === selectedGroup.id)
    : [];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedGroup(null);
        setPdfOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!course) {
    const isId = state.lang === "ID";
    return (
      <AppShell breadcrumb={isId ? "Mata kuliah" : "Courses"}>
        <section className="bento-card rounded-3xl border p-10 text-center flex flex-col items-center gap-3">
          <h1 className="text-[18px] font-semibold">
            {isId ? "Belum ada mata kuliah" : "No courses yet"}
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            {isId
              ? "Buat mata kuliah pertama Anda di Beranda Dosen untuk mendapatkan kode bergabung dan mulai memantau kelompok."
              : "Create your first course on the Lecturer Dashboard to get a join code and start tracking groups."}
          </p>
          <Link
            href="/lecturer"
            className="mt-1 min-h-[36px] px-4 inline-flex items-center rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium hover:opacity-90"
          >
            {isId ? "← Buka Beranda Dosen" : "← Go to Lecturer Dashboard"}
          </Link>
        </section>
      </AppShell>
    );
  }

  return (
    <AppShell breadcrumb={`${course.code} · ${course.title}`}>
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-tight">
              {course.title}
            </h1>
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {course.code} · {course.section}
            </span>
          </div>
          <p className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Join code: {course.joinCode} · {course.studentCount} students ·{" "}
            {course.groupCount} groups
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {state.courses.length > 1 && (
            <SelectField
              ariaLabel="Select course"
              value={course.id}
              onValueChange={(val) =>
                router.push(`/lecturer/courses?course=${val}`)
              }
              options={state.courses.map((c) => ({
                value: c.id,
                label: `${c.code} · ${c.title}`,
              }))}
            />
          )}
          <button
            type="button"
            onClick={() => setPdfOpen(true)}
            className="min-h-[36px] px-4 rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
          >
            Export PDF report
          </button>
          <Link
            href="/lecturer/assignments/new"
            className="min-h-[36px] px-4 inline-flex items-center rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
          >
            {isId ? "Tugas baru" : "New assignment"}
          </Link>
          {confirmDeleteCourse ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  deleteCourse(course.id);
                  setConfirmDeleteCourse(false);
                  router.push("/lecturer");
                }}
                className="min-h-[36px] px-3 rounded-lg bg-status-overdue text-white text-[12px] font-medium hover:opacity-90"
              >
                {isId ? "Ya, hapus kelas" : "Confirm delete"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteCourse(false)}
                className="min-h-[36px] px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px]"
              >
                {isId ? "Batal" : "Cancel"}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteCourse(true)}
              className="min-h-[36px] px-3 rounded-lg border border-light-border dark:border-dark-border text-[13px] text-status-overdue hover:bg-status-overdue/10"
            >
              {isId ? "Hapus kelas" : "Delete course"}
            </button>
          )}
        </div>
      </section>

      {/* Tabs */}
      <div className="border-b border-light-border dark:border-dark-border flex items-center gap-6">
        <button
          type="button"
          onClick={() => setTab("groups")}
          className={`pb-2.5 text-[13px] font-medium border-b-2 ${
            tab === "groups"
              ? "border-baton-amber text-light-on-surface dark:text-dark-on-surface"
              : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant"
          }`}
        >
          Groups & assignments
        </button>
        <button
          type="button"
          onClick={() => setTab("students")}
          className={`pb-2.5 text-[13px] font-medium border-b-2 ${
            tab === "students"
              ? "border-baton-amber text-light-on-surface dark:text-dark-on-surface"
              : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant"
          }`}
        >
          Students
        </button>
      </div>

      {tab === "groups" ? (
        courseGroups.length === 0 ? (
          <div className="rounded-[10px] border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-8 text-center flex flex-col items-center gap-2">
            <span className="text-[14px] font-medium">No groups in {course.code} yet</span>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Publish a group assignment or share join code{" "}
              <span className="font-mono">{course.joinCode}</span> with students.
            </p>
          </div>
        ) : (
        <div key="tab-groups" className="animate-tab-enter overflow-x-auto border-t border-light-border dark:border-dark-border">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border dark:border-dark-border h-9 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="font-normal pr-4">Group</th>
                <th className="font-normal pr-4">Members</th>
                <th className="font-normal pr-4">Status</th>
                <th className="font-normal pr-4 text-right">Progress</th>
                <th className="font-normal text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {courseGroups.map((g) => (
                <tr
                  key={g.id}
                  onClick={() => router.push(`/lecturer/groups/${g.id}`)}
                  className="border-b border-light-border dark:border-dark-border h-11 hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated cursor-pointer"
                >
                  <td className="pr-4 text-[13px] font-medium">{g.name}</td>
                  <td className="pr-4 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {g.members.map((m) => m.name.split(" ")[0]).join(", ")}
                  </td>
                  <td
                    className={`pr-4 text-[13px] ${
                      g.health === "overdue" ? "text-status-overdue" : ""
                    }`}
                  >
                    {localizeGroupIssue(g.issueSummary, state.lang)}
                  </td>
                  <td className="pr-4 font-mono text-[12px] text-right tabular-nums">
                    <div className="inline-flex items-center gap-2.5 justify-end">
                      <div className="w-16 h-1.5 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden hidden sm:block">
                        <div
                          className="h-full rounded-full bg-baton-amber transition-all duration-500 ease-out"
                          style={{ width: `${g.progressPct}%` }}
                        />
                      </div>
                      <span>{g.progressPct}%</span>
                    </div>
                  </td>
                  <td
                    className="text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Link
                      href={`/lecturer/groups/${g.id}`}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-baton-amber-light dark:text-baton-amber hover:underline"
                    >
                      <span>{state.lang === "ID" ? "Detail" : "Inspect"}</span>
                      <span aria-hidden="true">›</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )
      ) : courseStudents.length === 0 ? (
        <div className="rounded-[10px] border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-8 text-center flex flex-col items-center gap-2">
          <span className="text-[14px] font-medium">No enrolled student groups yet</span>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Students will appear here once they join {course.code}.
          </p>
        </div>
      ) : (
        <div key="tab-students" className="animate-tab-enter overflow-x-auto border-t border-light-border dark:border-dark-border">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border dark:border-dark-border h-9 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="font-normal pr-4">Student</th>
                <th className="font-normal pr-4">NIM</th>
                <th className="font-normal pr-4">Group</th>
                <th className="font-normal pr-4 text-right">Contribution</th>
                <th className="font-normal text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {courseStudents.map((m, idx) => (
                <tr
                  key={`${m.groupName}-${m.id}`}
                  className="border-b border-light-border dark:border-dark-border h-11 hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                >
                  <td className="pr-4 text-[13px] font-medium">{m.name}</td>
                  <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    12022200{41 + idx * 7}
                  </td>
                  <td className="pr-4 text-[13px]">{m.groupName}</td>
                  <td className="pr-4 font-mono text-[12px] text-right tabular-nums">
                    {m.contributionPct}%
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      onClick={() => remindMember(m.name, `${course.code} check-in`)}
                      className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    >
                      Nudge
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Group Detail Drawer (Lecturer View) */}
      {selectedGroup && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs overscroll-contain"
          onClick={() => setSelectedGroup(null)}
        >
          <div
            className="animate-drawer-right w-full max-w-[520px] h-full glass-elevated border-l p-6 flex flex-col gap-5 overflow-y-auto overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-4 border-b border-light-border dark:border-dark-border">
              <div>
                <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {selectedGroup.courseCode} · Lecturer inspection
                </span>
                <h2 className="text-[20px] font-semibold">{selectedGroup.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGroup(null)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>

            {selectedGroupSubtasks.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-medium">Baton chain</span>
                <BatonChain subtasks={selectedGroupSubtasks} />
              </div>
            )}

            <div className="flex flex-col gap-3">
              <span className="text-[13px] font-medium">Member contributions</span>
              <div className="border-t border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">
                {selectedGroup.members.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[13px] font-medium">{m.name}</div>
                      <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {m.roleLabel} · {m.handoversCompleted} handovers
                      </div>
                    </div>
                    <span className="font-mono text-[13px] tabular-nums">
                      {m.contributionPct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-auto pt-4 border-t border-light-border dark:border-dark-border flex justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedGroup(null);
                  setPdfOpen(true);
                }}
                className="h-9 px-4 rounded-lg border border-light-border dark:border-dark-border text-[13px]"
              >
                Export PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  remindMember(
                    selectedGroup.name,
                    selectedGroup.issueSummary ?? "Progress check"
                  )
                }
                className="h-9 px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
              >
                Send reminder
              </button>
            </div>
          </div>
        </div>
      )}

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
                {state.lang === "ID"
                  ? "Pratinjau ekspor — Audit Kontribusi & Estafet (PDF)"
                  : "Export preview — Contribution & Baton Audit (PDF)"}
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

            <div className="p-5 rounded-lg border border-light-border dark:border-dark-border bg-white text-zinc-900 flex flex-col gap-3 text-[12px]">
              <div className="flex justify-between border-b border-zinc-200 pb-2">
                <strong>AcademiaFlow Audit · {course.code} {course.title}</strong>
                <span className="font-mono">5 Dec 2026</span>
              </div>
              {courseGroups[0] ? (
                <>
                  <div>
                    <strong>{courseGroups[0].name}</strong> — {courseGroups[0].assignmentTitle}
                  </div>
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 text-zinc-500">
                        <th className="py-1">Member</th>
                        <th className="py-1 text-right">Handovers</th>
                        <th className="py-1 text-right">Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {computeContribution(courseGroups[0], state.subtasks).members.map((m) => (
                        <tr key={m.id} className="border-b border-zinc-100">
                          <td className="py-1.5">{m.name}</td>
                          <td className="py-1.5 text-right font-mono">{m.acceptedHandovers}</td>
                          <td className="py-1.5 text-right font-mono">{m.contributionPct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : (
                <p className="text-zinc-500">No group data recorded for {course.code} yet.</p>
              )}
            </div>

            <div className="no-print flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPdfOpen(false)}
                className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
              >
                {state.lang === "ID" ? "Tutup" : "Close"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
              >
                {state.lang === "ID" ? "Cetak / Simpan PDF" : "Print / Save PDF"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function LecturerCoursesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <LecturerCoursesContent />
    </Suspense>
  );
}

