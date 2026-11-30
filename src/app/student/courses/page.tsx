"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";

export default function StudentCoursesPage() {
  const { state, currentUser, joinCourse } = useApp();
  const isId = state.lang === "ID";
  const [joinOpen, setJoinOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const enrolledCourses = state.courses.filter((c) =>
    c.enrolledStudentIds.includes(currentUser.id)
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setJoinOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await joinCourse(code);
    if (!res.ok) {
      setError(res.error ?? (isId ? "Kode tidak valid" : "Invalid code"));
      return;
    }
    setCode("");
    setError("");
    setJoinOpen(false);
  };

  return (
    <AppShell breadcrumb={isId ? "Mata kuliah" : "My courses"}>
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold tracking-tight">
            {isId ? "Mata kuliah saya" : "My courses"}
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? "Mata kuliah yang diikuti dan tugas kelompok aktif"
              : "Enrolled courses and active group assignments"}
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

      <div className="flex flex-col gap-6">
        {enrolledCourses.map((course) => {
          const courseAssignments = state.assignments.filter(
            (a) => a.courseId === course.id
          );
          return (
            <div
              key={course.id}
              className="bento-card glass-card-hover rounded-3xl border p-6 flex flex-col gap-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-light-border dark:border-dark-border">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[16px] font-semibold">{course.title}</span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {course.code} · {course.section}
                    </span>
                  </div>
                  <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Lecturer: {course.lecturerName}
                  </span>
                </div>
                <div className="flex flex-col sm:items-end gap-1">
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Code: {course.joinCode}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-light-border dark:border-dark-border text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {courseAssignments.length} active{" "}
                    {courseAssignments.length === 1 ? "assignment" : "assignments"}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {courseAssignments.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="text-[14px] font-medium">{a.title}</span>
                      <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl">
                        {a.description}
                      </p>
                      <span className="font-mono text-[12px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                        Due {a.dueDate}
                      </span>
                    </div>
                    <Link
                      href={`/student/workspace?assignment=${a.id}`}
                      className="min-h-[32px] px-3 inline-flex items-center rounded-xl border border-light-border dark:border-dark-border text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated shrink-0 self-start sm:self-center"
                    >
                      {isId ? "Buka ruang kelompok →" : "Open group workspace →"}
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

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
            <h2 className="text-[16px] font-semibold">
              {isId ? "Gabung mata kuliah" : "Join a course"}
            </h2>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId
                ? "Masukkan kode kelas 6 karakter yang diberikan oleh dosen Anda."
                : "Enter the 6-character class code provided by your lecturer."}
            </p>
            <form onSubmit={handleJoin} noValidate className="flex flex-col gap-3">
              <input
                autoFocus
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError("");
                }}
                placeholder={isId ? "Contoh: AB12CD" : "e.g. AB12CD"}
                className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border font-mono text-[14px] uppercase bg-light-background dark:bg-dark-background focus:outline-none"
              />
              {error && <span className="text-[12px] text-status-overdue">{error}</span>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setJoinOpen(false)}
                  className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
                >
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
                >
                  {isId ? "Gabung" : "Join"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

