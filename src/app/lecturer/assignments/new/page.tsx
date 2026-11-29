"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";

export default function NewGroupAssignmentPage() {
  const router = useRouter();
  const { state, createAssignment } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [courseId, setCourseId] = useState(state.courses[0]?.id ?? "c-if2240");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("22 Dec 2026 · 23:59");
  const [description, setDescription] = useState("");

  const [groupFormation, setGroupFormation] = useState<"auto" | "existing">(
    "existing"
  );
  const [requireEvidence, setRequireEvidence] = useState(true);
  const [autoRemindOverdue, setAutoRemindOverdue] = useState(true);
  const [maxHoldDays, setMaxHoldDays] = useState(3);

  const selectedCourse =
    state.courses.find((c) => c.id === courseId) ?? state.courses[0];

  const handlePublish = () => {
    createAssignment({
      courseId: selectedCourse.id,
      courseCode: selectedCourse.code,
      title: title.trim() || "Midterm Relay Project",
      description:
        description.trim() ||
        "Collaborative group project tracked with AcademiaFlow relay batons.",
      dueDate,
      requireEvidence,
      autoRemindOverdue,
      maxHoldDays,
    });
    router.push("/lecturer");
  };

  return (
    <AppShell breadcrumb="New group assignment">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <h1 className="text-[24px] font-semibold tracking-tight">
            New group assignment
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Step {step} of 3 —{" "}
            {step === 1
              ? "Assignment details"
              : step === 2
              ? "Groups & members"
              : "Relay rules"}
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-[12px]">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`px-2.5 py-1 rounded border ${
                step === n
                  ? "border-baton-amber text-baton-amber-light dark:text-baton-amber"
                  : "border-light-border dark:border-dark-border text-light-on-surface-variant dark:text-dark-on-surface-variant"
              }`}
            >
              0{n}
            </span>
          ))}
        </div>
      </section>

      <div className="max-w-[640px] rounded-[10px] border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-6 flex flex-col gap-5">
        {step === 1 && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Course</label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
              >
                {state.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.title} ({c.section})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Assignment title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Final Project: Campus Library System"
                className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Due date</label>
              <input
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[13px]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Brief / deliverables</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe expected deliverables and milestones..."
                className="p-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
              />
            </div>
          </>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4">
            <span className="text-[13px] font-medium">Group setup</span>
            <button
              type="button"
              onClick={() => setGroupFormation("existing")}
              className={`p-4 rounded-lg border text-left flex flex-col gap-1 ${
                groupFormation === "existing"
                  ? "border-baton-amber bg-light-surface-elevated dark:bg-dark-surface-elevated"
                  : "border-light-border dark:border-dark-border"
              }`}
            >
              <span className="text-[14px] font-medium">
                Reuse existing course groups (11 groups)
              </span>
              <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Team Orion, Team Atlas, Team Lyra, and 8 other groups in{" "}
                {selectedCourse.code}.
              </span>
            </button>

            <button
              type="button"
              onClick={() => setGroupFormation("auto")}
              className={`p-4 rounded-lg border text-left flex flex-col gap-1 ${
                groupFormation === "auto"
                  ? "border-baton-amber bg-light-surface-elevated dark:bg-dark-surface-elevated"
                  : "border-light-border dark:border-dark-border"
              }`}
            >
              <span className="text-[14px] font-medium">
                Auto-assign balanced groups of 4
              </span>
              <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Randomly distribute {selectedCourse.studentCount} enrolled students.
              </span>
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-4">
            <label className="flex items-start justify-between gap-4 py-2 border-b border-light-border dark:border-dark-border cursor-pointer">
              <div>
                <div className="text-[13px] font-medium">
                  Require evidence on handover
                </div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Students must attach a commit, PR, Figma, or Drive link to pass the baton.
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
                  Auto-remind overdue holders
                </div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Send automatic nudges when a sub-task exceeds its due date.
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
                <div className="text-[13px] font-medium">Max hold duration (days)</div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Flag group as stalled if no handover occurs within this window.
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
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
            className="h-9 px-4 rounded-lg border border-light-border dark:border-dark-border text-[13px] disabled:opacity-40"
          >
            Back
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))}
              className="h-9 px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePublish}
              className="h-9 px-4 rounded-lg bg-baton-amber text-on-baton-amber text-[13px] font-medium"
            >
              Publish assignment
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}

