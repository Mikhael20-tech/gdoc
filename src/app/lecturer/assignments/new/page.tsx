"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { SelectField } from "@/components/SelectField";
import { useApp } from "@/lib/store";

export default function NewGroupAssignmentPage() {
  const router = useRouter();
  const { state, createAssignment } = useApp();
  const isId = state.lang === "ID";

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [courseId, setCourseId] = useState(state.courses[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("2026-12-22");
  const [description, setDescription] = useState("");
  const [stepError, setStepError] = useState("");

  const [groupFormation, setGroupFormation] = useState<"auto" | "existing">(
    "existing"
  );
  const [requireEvidence, setRequireEvidence] = useState(true);
  const [autoRemindOverdue, setAutoRemindOverdue] = useState(true);
  const [maxHoldDays, setMaxHoldDays] = useState(3);

  const selectedCourse =
    state.courses.find((c) => c.id === courseId) ?? state.courses[0];
  const previewGroups = selectedCourse
    ? state.groups.filter((g) => g.courseId === selectedCourse.id)
    : [];

  if (!selectedCourse) {
    return (
      <AppShell breadcrumb={isId ? "Tugas kelompok baru" : "New group assignment"}>
        <section className="bento-card rounded-3xl border p-10 text-center flex flex-col items-center gap-3">
          <h1 className="text-[18px] font-semibold">
            {isId ? "Buat mata kuliah terlebih dahulu" : "Create a course first"}
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            {isId
              ? "Anda perlu minimal satu mata kuliah sebelum dapat mempublikasikan tugas kelompok baru."
              : "You need at least one course before publishing a new group assignment."}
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

  const handleNext = () => {
    if (step === 1) {
      if (!title.trim()) {
        setStepError(
          isId ? "Judul tugas wajib diisi." : "Assignment title is required."
        );
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      if (dueDate && dueDate < today) {
        setStepError(
          isId
            ? "Tanggal tenggat tidak boleh di masa lalu."
            : "Due date cannot be in the past."
        );
        return;
      }
    }
    setStepError("");
    setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s));
  };

  const handlePublish = () => {
    if (!title.trim()) {
      setStep(1);
      setStepError(
        isId ? "Judul tugas wajib diisi." : "Assignment title is required."
      );
      return;
    }
    createAssignment({
      courseId: selectedCourse.id,
      courseCode: selectedCourse.code,
      title: title.trim(),
      description:
        description.trim() ||
        (isId
          ? "Proyek kelompok kolaboratif yang dilacak dengan estafet AcademiaFlow."
          : "Collaborative group project tracked with AcademiaFlow relay batons."),
      dueDate: `${dueDate} · 23:59`,
      requireEvidence,
      autoRemindOverdue,
      maxHoldDays,
    });
    router.push("/lecturer/assignments");
  };

  return (
    <AppShell breadcrumb={isId ? "Tugas kelompok baru" : "New group assignment"}>
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold tracking-tight">
            {isId ? "Tugas kelompok baru" : "New group assignment"}
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId ? `Langkah ${step} dari 3 — ` : `Step ${step} of 3 — `}
            {step === 1
              ? isId
                ? "Detail tugas"
                : "Assignment details"
              : step === 2
              ? isId
                ? "Kelompok & anggota"
                : "Groups & members"
              : isId
              ? "Aturan estafet"
              : "Relay rules"}
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-[12px]">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`px-2.5 py-1 rounded-lg border ${
                step === n
                  ? "border-baton-amber text-baton-amber-light dark:text-baton-amber font-medium"
                  : "border-light-border dark:border-dark-border text-light-on-surface-variant dark:text-dark-on-surface-variant"
              }`}
            >
              0{n}
            </span>
          ))}
        </div>
      </section>

      <div className="max-w-[680px] rounded-3xl border bento-card p-6 flex flex-col gap-5">
        {step === 1 && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">
                {isId ? "Mata kuliah" : "Course"}
              </label>
              <SelectField
                ariaLabel={isId ? "Mata kuliah" : "Course"}
                value={selectedCourse.id}
                onValueChange={setCourseId}
                className="w-full"
                options={state.courses.map((c) => ({
                  value: c.id,
                  label: `${c.code} · ${c.title} (${c.section})`,
                }))}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">
                {isId ? "Judul tugas *" : "Assignment title *"}
              </label>
              <input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (stepError) setStepError("");
                }}
                placeholder="e.g. Final Project: Campus Library System"
                className={`h-9 px-3 rounded-lg border bg-light-background dark:bg-dark-background text-[13px] ${
                  stepError && !title.trim()
                    ? "border-status-overdue"
                    : "border-light-border dark:border-dark-border"
                }`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">
                {isId ? "Tanggal tenggat" : "Due date"}
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  if (stepError) setStepError("");
                }}
                className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[13px]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">
                {isId ? "Deskripsi & keluaran" : "Brief / deliverables"}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isId
                    ? "Jelaskan keluaran dan milestone yang diharapkan..."
                    : "Describe expected deliverables and milestones..."
                }
                className="p-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
              />
            </div>

            {stepError && (
              <span className="text-[12px] text-status-overdue">{stepError}</span>
            )}
          </>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4">
            <span className="text-[13px] font-medium">
              {isId ? "Pengaturan kelompok" : "Group setup"}
            </span>
            <button
              type="button"
              onClick={() => setGroupFormation("existing")}
              className={`p-4 rounded-2xl border text-left flex flex-col gap-1 ${
                groupFormation === "existing"
                  ? "border-baton-amber bg-light-surface-elevated dark:bg-dark-surface-elevated"
                  : "border-light-border dark:border-dark-border"
              }`}
            >
              <span className="text-[14px] font-medium">
                {isId
                  ? `Gunakan kelompok yang sudah ada (${selectedCourse.groupCount} kelompok)`
                  : `Reuse existing course groups (${selectedCourse.groupCount} groups)`}
              </span>
              <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {previewGroups.slice(0, 3).map((g) => g.name).join(", ") || selectedCourse.code}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setGroupFormation("auto")}
              className={`p-4 rounded-2xl border text-left flex flex-col gap-1 ${
                groupFormation === "auto"
                  ? "border-baton-amber bg-light-surface-elevated dark:bg-dark-surface-elevated"
                  : "border-light-border dark:border-dark-border"
              }`}
            >
              <span className="text-[14px] font-medium">
                {isId
                  ? "Bagi otomatis kelompok seimbang (4 orang)"
                  : "Auto-assign balanced groups of 4"}
              </span>
              <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isId
                  ? `Distribusikan ${selectedCourse.studentCount} mahasiswa terdaftar secara merata.`
                  : `Randomly distribute ${selectedCourse.studentCount} enrolled students.`}
              </span>
            </button>

            {previewGroups.length > 0 && (
              <div className="p-4 rounded-2xl border border-light-border dark:border-dark-border bg-light-surface-elevated/60 dark:bg-dark-surface-elevated/50 flex flex-col gap-2">
                <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId ? "Pratinjau kelompok:" : "Group preview:"}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12px]">
                  {previewGroups.slice(0, 4).map((g) => (
                    <div key={g.id} className="flex flex-col">
                      <span className="font-medium">{g.name}</span>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {g.members.map((m) => m.name.split(" ")[0]).join(", ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-4">
            <div className="p-3 rounded-xl border border-baton-amber/30 bg-baton-amber/[0.05] flex flex-col gap-1.5 text-[12px]">
              <span className="font-semibold text-baton-amber-light dark:text-baton-amber">
                {isId ? "Aturan inti terkunci (selalu aktif):" : "Core relay rules (always active):"}
              </span>
              <span>• {isId ? "Penerima wajib menerima serah-terima sebelum estafet berpindah" : "Recipient must accept handover before baton transfers"}</span>
              <span>• {isId ? "Mahasiswa boleh melaporkan anggota tidak aktif secara privat ke dosen" : "Students may privately report inactive teammates to lecturer"}</span>
            </div>

            <label className="flex items-start justify-between gap-4 py-2 border-b border-light-border dark:border-dark-border cursor-pointer">
              <div>
                <div className="text-[13px] font-medium">
                  {isId ? "Wajibkan bukti saat serah-terima" : "Require evidence on handover"}
                </div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId
                    ? "Mahasiswa harus melampirkan tautan commit, PR, Figma, atau Drive."
                    : "Students must attach a commit, PR, Figma, or Drive link to pass the baton."}
                </div>
              </div>
              <input
                type="checkbox"
                checked={requireEvidence}
                onChange={(e) => setRequireEvidence(e.target.checked)}
                className="mt-1 accent-baton-amber"
              />
            </label>

            <label className="flex items-start justify-between gap-4 py-2 border-b border-light-border dark:border-dark-border cursor-pointer">
              <div>
                <div className="text-[13px] font-medium">
                  {isId ? "Ingatkan pemegang tugas terlambat otomatis" : "Auto-remind overdue holders"}
                </div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId
                    ? "Kirim pengingat otomatis saat sub-tugas melewati tenggat."
                    : "Send automatic nudges when a sub-task exceeds its due date."}
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoRemindOverdue}
                onChange={(e) => setAutoRemindOverdue(e.target.checked)}
                className="mt-1 accent-baton-amber"
              />
            </label>

            <div className="flex items-center justify-between gap-4 py-2">
              <div>
                <div className="text-[13px] font-medium">
                  {isId ? "Durasi tahan maks (hari)" : "Max hold duration (days)"}
                </div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId
                    ? "Tandai kelompok macet jika tidak ada serah-terima dalam rentang ini."
                    : "Flag group as stalled if no handover occurs within this window."}
                </div>
              </div>
              <input
                type="number"
                min={1}
                max={14}
                value={maxHoldDays}
                onChange={(e) => setMaxHoldDays(Number(e.target.value))}
                className="w-20 h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[13px] text-right"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-light-border dark:border-dark-border">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setStepError("");
              setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s));
            }}
            className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px] disabled:opacity-40"
          >
            {isId ? "Kembali" : "Back"}
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="h-9 px-4 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
            >
              {isId ? "Lanjut" : "Continue"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePublish}
              className="h-9 px-4 rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium"
            >
              {isId ? "Publikasikan tugas" : "Publish assignment"}
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
