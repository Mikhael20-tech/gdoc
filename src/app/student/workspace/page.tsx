"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { BatonChain } from "@/components/BatonChain";
import { SelectField } from "@/components/SelectField";
import { StatusDot } from "@/components/StatusDot";
import { useApp } from "@/lib/store";
import { Subtask } from "@/lib/types";
import {
  computeContribution,
  formatCount,
  localizeActivityEvent,
  localizeDateText,
  localizeRelativeTime,
  normalizeOptionalUrl,
} from "@/lib/utils";

function GroupWorkspaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const assignmentParam = searchParams.get("assignment");
  const {
    state,
    currentUser,
    handoverBaton,
    submitToLecturer,
    addSubtaskEvidence,
    deleteSubtaskEvidence,
    remindMember,
    submitInactiveReport,
  } = useApp();
  const isId = state.lang === "ID";

  const myGroups = state.groups.filter((g) =>
    g.members.some((m) => m.id === currentUser.id)
  );
  const group =
    (assignmentParam
      ? myGroups.find((g) => g.assignmentId === assignmentParam)
      : undefined) ??
    myGroups[0] ??
    state.groups[0];
  const groupAssignment = group
    ? state.assignments.find((a) => a.id === group.assignmentId)
    : undefined;
  const subtasks = group ? state.subtasks.filter((s) => s.groupId === group.id) : [];
  const contribution = group
    ? computeContribution(group, state.subtasks)
    : { members: [], hasAcceptedWork: false, progressPct: 0 };
  const myHeldSubtasks = subtasks.filter(
    (s) =>
      s.holderId === currentUser.id &&
      (s.status === "holding" || s.status === "returned")
  );
  const groupActivities = group
    ? state.activities.filter((a) => a.groupId === group.id)
    : [];

  const [tab, setTab] = useState<"baton" | "contribution" | "activity">("baton");
  const [selectedSubtaskId, setSelectedSubtaskId] = useState<string | null>(null);
  const selectedSubtask =
    subtasks.find((s) => s.id === selectedSubtaskId) ?? null;

  // Evidence inline form in detail drawer (A6)
  const [newEvLabel, setNewEvLabel] = useState("");
  const [newEvUrl, setNewEvUrl] = useState("");
  const [evError, setEvError] = useState("");

  // Handover modal (A2, A5)
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [handoverSubtaskId, setHandoverSubtaskId] = useState<string>("");
  const [toMemberId, setToMemberId] = useState<string>("");
  const [allowChangeRecipient, setAllowChangeRecipient] = useState(false);
  const [handoverNote, setHandoverNote] = useState("");
  const [workTitle, setWorkTitle] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [handoverError, setHandoverError] = useState("");

  // Report drawer (E1, B3)
  const otherMembers = (group?.members ?? []).filter((m) => m.id !== currentUser.id);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState(otherMembers[0]?.name ?? "");
  const [reportChecks, setReportChecks] = useState<string[]>([]);
  const [reportReason, setReportReason] = useState("");
  const [reportError, setReportError] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedSubtaskId(null);
        setHandoverOpen(false);
        setReportOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const getNextRecipientFor = (st: Subtask) => {
    const stLane = st.lane ?? "main";
    const sameLaneNext = subtasks
      .filter(
        (s) =>
          (s.lane ?? "main") === stLane &&
          s.order > st.order &&
          s.holderId !== currentUser.id &&
          s.status !== "done"
      )
      .sort((a, b) => a.order - b.order)[0];

    const fallbackFinalMain =
      stLane === "parallel"
        ? subtasks
            .filter(
              (s) =>
                (s.lane ?? "main") === "main" &&
                s.holderId !== currentUser.id &&
                s.status !== "done"
            )
            .sort((a, b) => b.order - a.order)[0]
        : undefined;

    const nextInChain = sameLaneNext ?? fallbackFinalMain;

    const eligibleBase = otherMembers.filter((m) => {
      const mTasks = subtasks.filter((s) => s.holderId === m.id);
      return mTasks.some((t) => t.status !== "done" && (t.lane ?? "main") === "main") ||
        m.id === nextInChain?.holderId;
    });
    const pool = eligibleBase.length > 0 ? eligibleBase : otherMembers;
    const defaultRecipientId = nextInChain?.holderId ?? pool[0]?.id ?? "";
    const sortedEligible = [...pool].sort((a, b) =>
      a.id === defaultRecipientId ? -1 : b.id === defaultRecipientId ? 1 : 0
    );

    return {
      defaultRecipientId,
      eligibleMembers: sortedEligible,
      hasNextInChain: Boolean(nextInChain),
    };
  };

  const openHandoverFor = (st?: Subtask) => {
    const targetSubtask =
      st &&
      st.holderId === currentUser.id &&
      (st.status === "holding" || st.status === "returned")
        ? st
        : myHeldSubtasks[0];
    if (!targetSubtask) return;
    const { defaultRecipientId } = getNextRecipientFor(targetSubtask);
    setHandoverSubtaskId(targetSubtask.id);
    setToMemberId(defaultRecipientId);
    setAllowChangeRecipient(false);
    setWorkTitle(targetSubtask.evidenceLabel ?? "");
    setEvidenceUrl(
      targetSubtask.evidences?.find((ev) => ev.url)?.url ?? targetSubtask.evidenceUrl ?? ""
    );
    setHandoverError("");
    setHandoverOpen(true);
  };

  const handleAddEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubtask) return;
    if (!newEvLabel.trim()) {
      setEvError(
        isId
          ? "Judul atau keterangan hasil kerja wajib diisi."
          : "Work label or deliverable title is required."
      );
      return;
    }
    const parsed = normalizeOptionalUrl(newEvUrl);
    if (!parsed.ok) {
      setEvError(
        isId
          ? "Format tautan tidak valid (contoh: https://drive.google.com/...)"
          : "Invalid URL format (e.g. https://drive.google.com/...)"
      );
      return;
    }
    addSubtaskEvidence(selectedSubtask.id, newEvLabel.trim(), parsed.url ?? "");
    setNewEvLabel("");
    setNewEvUrl("");
    setEvError("");
  };

  const handleHandoverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = normalizeOptionalUrl(evidenceUrl);
    if (!parsed.ok) {
      setHandoverError(
        isId
          ? "Format tautan tidak valid (contoh: https://drive.google.com/...)"
          : "Invalid link format (e.g. https://drive.google.com/...)"
      );
      return;
    }
    if (!handoverNote.trim()) {
      setHandoverError(
        isId
          ? "Catatan apa yang sudah dikerjakan wajib diisi."
          : "Please describe what you worked on in the note."
      );
      return;
    }
    handoverBaton({
      subtaskId: handoverSubtaskId,
      toMemberId,
      note: handoverNote.trim(),
      evidenceUrl: parsed.url,
      evidenceLabel: workTitle.trim() || undefined,
    });
    setWorkTitle("");
    setEvidenceUrl("");
    setHandoverNote("");
    setHandoverError("");
    setHandoverOpen(false);
    setSelectedSubtaskId(null);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reportReason.trim().length < 30) {
      setReportError(
        isId
          ? "Detail alasan minimal 30 karakter."
          : "Please provide at least 30 characters of context."
      );
      return;
    }
    const prefix = reportChecks.length > 0 ? `[${reportChecks.join(", ")}] ` : "";
    submitInactiveReport({
      groupId: group.id,
      targetMemberName: reportTarget,
      reason: `${prefix}${reportReason.trim()}`,
    });
    setReportReason("");
    setReportChecks([]);
    setReportError("");
    setReportOpen(false);
  };

  const lockedSubtask = subtasks.find((s) => s.id === handoverSubtaskId);
  const recipientMeta = lockedSubtask ? getNextRecipientFor(lockedSubtask) : null;

  // Auto-facts for selected member in Report drawer (E1)
  const targetMemberObj = otherMembers.find((m) => m.name === reportTarget) ?? otherMembers[0];
  const targetSubtasks = subtasks.filter((s) => s.holderId === targetMemberObj?.id);
  const targetActiveTask =
    targetSubtasks.find((s) => s.status === "overdue" || s.status === "holding") ??
    targetSubtasks[0];

  const isLastSubtask =
    selectedSubtask &&
    selectedSubtask.order === subtasks[subtasks.length - 1]?.order;

  if (!group) {
    return (
      <AppShell breadcrumb={isId ? "Ruang kelompok" : "Group workspace"}>
        <div className="bento-card rounded-3xl border p-10 text-center flex flex-col items-center gap-3">
          <h1 className="text-[18px] font-semibold">
            {isId ? "Belum ada kelompok aktif" : "No active group yet"}
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            {isId
              ? "Gabung mata kuliah terlebih dahulu atau tunggu dosen memublikasikan tugas estafet."
              : "Join a course first or wait for your lecturer to publish a relay assignment."}
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell breadcrumb={`${group.name} · ${group.courseCode}`}>
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-tight">
              {group.name}
            </h1>
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {group.courseCode}
            </span>
          </div>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {group.assignmentTitle}
            {groupAssignment?.dueDate
              ? ` · ${isId ? "Tenggat" : "Due"} ${localizeDateText(groupAssignment.dueDate, state.lang)}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {myGroups.length > 1 && (
            <SelectField
              ariaLabel={isId ? "Pilih tugas kelompok" : "Select group assignment"}
              size="sm"
              value={group.assignmentId}
              onValueChange={(val) => router.push(`/student/workspace?assignment=${val}`)}
              options={myGroups.map((mg) => ({
                value: mg.assignmentId,
                label: `${mg.courseCode} · ${mg.name} — ${mg.assignmentTitle}`,
              }))}
            />
          )}
          <button
            type="button"
            disabled={otherMembers.length === 0}
            onClick={() => {
              setReportError("");
              setReportOpen(true);
            }}
            className="min-h-[36px] px-3 rounded-xl border border-light-border dark:border-dark-border text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isId ? "Laporkan anggota tidak aktif" : "Report inactive member"}
          </button>
          <button
            type="button"
            onClick={() => openHandoverFor()}
            disabled={myHeldSubtasks.length === 0}
            title={
              myHeldSubtasks.length === 0
                ? isId
                  ? "Kamu sedang tidak memegang estafet"
                  : "You are not holding a baton right now"
                : undefined
            }
            className="min-h-[36px] px-4 rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {myHeldSubtasks.length === 0
              ? isId
                ? "Tidak memegang estafet"
                : "Not holding a baton"
              : isId
              ? "Serahkan estafet"
              : "Hand over baton"}
          </button>
        </div>
      </section>

      {/* Baton Chain Overview */}
      <section className="bento-card glass-card-hover rounded-3xl border p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium">
            {isId ? "Rantai estafet" : "Relay chain"}
          </span>
          <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {subtasks.filter((s) => s.status === "done").length} {isId ? "dari" : "of"}{" "}
            {subtasks.length} {isId ? "selesai" : "done"}
          </span>
        </div>
        <BatonChain
          subtasks={subtasks}
          onSelectSubtask={(st) => setSelectedSubtaskId(st.id)}
        />
      </section>

      {/* Tabs */}
      <div className="border-b border-light-border dark:border-dark-border flex items-center gap-6">
        {(
          [
            { id: "baton", label: isId ? "Sub-tugas" : "Sub-tasks" },
            { id: "contribution", label: isId ? "Kontribusi" : "Contribution" },
            { id: "activity", label: isId ? "Aktivitas" : "Activity" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`pb-2.5 text-[13px] font-medium border-b-2 transition-colors ${
              tab === t.id
                ? "border-baton-amber text-light-on-surface dark:text-dark-on-surface"
                : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "baton" && (
        <div
          key="tab-baton"
          className="animate-tab-enter bento-card rounded-3xl border p-6 overflow-x-auto"
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-border dark:border-dark-border h-9 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="font-normal pr-4">#</th>
                <th className="font-normal pr-4">{isId ? "Sub-tugas" : "Sub-task"}</th>
                <th className="font-normal pr-4">{isId ? "Pemegang saat ini" : "Current holder"}</th>
                <th className="font-normal pr-4">Status</th>
                <th className="font-normal pr-4">{isId ? "Tenggat" : "Due"}</th>
                <th className="font-normal text-right">{isId ? "Aksi" : "Actions"}</th>
              </tr>
            </thead>
            <tbody>
              {subtasks.map((st) => {
                const canHandover =
                  st.holderId === currentUser.id &&
                  (st.status === "holding" || st.status === "returned");

                return (
                  <tr
                    key={st.id}
                    onClick={() => setSelectedSubtaskId(st.id)}
                    className="border-b last:border-b-0 border-light-border dark:border-dark-border h-12 hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated cursor-pointer"
                  >
                    <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {st.order}
                    </td>
                    <td className="pr-4 text-[13px] font-medium">{st.title}</td>
                    <td className="pr-4 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border text-[10px] font-medium inline-flex items-center justify-center shrink-0">
                          {st.holderName
                            .split(" ")
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join("")}
                        </span>
                        <span>
                          {st.holderName}
                          {st.pendingToName ? ` → ${st.pendingToName.split(" ")[0]}` : ""}
                        </span>
                      </span>
                    </td>
                    <td className="pr-4">
                      <StatusDot status={st.status} lang={state.lang} />
                    </td>
                    <td className="pr-4 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {localizeDateText(st.dueDate, state.lang)}
                    </td>
                    <td
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-3">
                        {canHandover && (
                          st.order === subtasks[subtasks.length - 1]?.order ? (
                            <button
                              type="button"
                              onClick={() => submitToLecturer(st.id)}
                              className="text-[12px] font-medium text-baton-amber-light dark:text-baton-amber hover:underline"
                            >
                              {isId ? "Kirim ke dosen" : "Submit to lecturer"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openHandoverFor(st)}
                              className="text-[12px] font-medium text-baton-amber-light dark:text-baton-amber hover:underline"
                            >
                              {isId ? "Serahkan" : "Hand over"}
                            </button>
                          )
                        )}
                        {st.status === "overdue" && (
                          <button
                            type="button"
                            onClick={() =>
                              remindMember(st.holderName, st.title, st.holderId)
                            }
                            className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                          >
                            {isId ? "Ingatkan" : "Remind"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedSubtaskId(st.id)}
                          className="text-[12px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary hover:text-light-on-surface dark:hover:text-dark-on-surface"
                        >
                          {isId ? "Detail ›" : "Detail ›"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === "contribution" && (
        <div
          key="tab-contribution"
          className="animate-tab-enter bento-card rounded-3xl border p-6 flex flex-col gap-4"
        >
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? "Kontribusi dihitung dari sub-tugas yang sudah diterima oleh pemegang berikutnya, ditimbang dengan bobot sub-tugas. Pekerjaan yang belum diterima tidak dihitung."
              : "Contribution = sub-tasks accepted by the next holder, weighted by sub-task scope. Unaccepted or overdue work is counted as 0%."}
          </p>
          <div className="border-t border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">
            {!contribution.hasAcceptedWork && (
              <p className="py-4 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isId ? "Belum ada pekerjaan yang diterima." : "No accepted work yet."}
              </p>
            )}
            {contribution.members.map((m) => (
              <div
                key={m.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-[200px]">
                  <span className="w-7 h-7 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border text-[12px] font-medium inline-flex items-center justify-center">
                    {m.initials}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-[13px] font-medium">{m.name}</span>
                    <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {m.roleLabel}
                    </span>
                  </div>
                </div>

                <div className="flex-1 max-w-md flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ease-out ${
                        m.id === currentUser.id
                          ? "bg-baton-amber"
                          : "bg-light-on-surface-variant dark:bg-dark-on-surface-variant"
                      }`}
                      style={{ width: `${m.contributionPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[12px] w-10 text-right tabular-nums">
                    {m.contributionPct}%
                  </span>
                </div>

                <div className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-4 tabular-nums">
                  <span>
                    {formatCount(
                      m.acceptedHandovers,
                      "accepted handover",
                      "accepted handovers",
                      "serah terima diterima",
                      state.lang
                    )}
                  </span>
                  <span>
                    {m.avgHoldHours !== null
                      ? isId
                        ? `rata-rata ${m.avgHoldHours}j`
                        : `avg ${m.avgHoldHours}h`
                      : "—"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "activity" && (
        <div
          key="tab-activity"
          className="animate-tab-enter bento-card rounded-3xl border p-6 divide-y divide-light-border dark:divide-dark-border"
        >
          {groupActivities.map((act) => {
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

      {/* Sub-task Detail Drawer (A6 + A3) */}
      {selectedSubtask && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-[60] flex justify-end bg-black/40 backdrop-blur-xs overscroll-contain"
          onClick={() => setSelectedSubtaskId(null)}
        >
          <div
            className="animate-drawer-right w-full max-w-[460px] h-full glass-elevated border-l p-6 flex flex-col gap-5 overflow-y-auto overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-light-border dark:border-dark-border">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId ? "Sub-tugas" : "Sub-task"} {selectedSubtask.order} · {group.name}
                </span>
                <h2 className="text-[18px] font-semibold">
                  {selectedSubtask.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedSubtaskId(null)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>

            <StatusDot status={selectedSubtask.status} lang={state.lang} />

            <p className="text-[13px] leading-5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {selectedSubtask.description}
            </p>

            <div className="grid grid-cols-2 gap-4 py-3 border-t border-b border-light-border dark:border-dark-border text-[13px]">
              <div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId ? "Pemegang saat ini" : "Current holder"}
                </div>
                <div className="font-medium mt-0.5">{selectedSubtask.holderName}</div>
              </div>
              <div>
                <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId ? "Tenggat" : "Due date"}
                </div>
                <div className="font-mono mt-0.5">{selectedSubtask.dueDate}</div>
              </div>
            </div>

            {/* Received from (A6) */}
            {selectedSubtask.receivedFromName && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId
                    ? `Diterima dari ${selectedSubtask.receivedFromName}`
                    : `Received from ${selectedSubtask.receivedFromName}`}
                </span>
                <div className="p-3 rounded-xl bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border text-[12px] flex flex-col gap-1">
                  {selectedSubtask.receivedFromNote && (
                    <p>{selectedSubtask.receivedFromNote}</p>
                  )}
                  {selectedSubtask.receivedFromEvidence && (
                    <span className="font-mono text-baton-amber-light dark:text-baton-amber">
                      {selectedSubtask.receivedFromEvidence}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Evidence list + Add evidence form (A6) */}
            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isId ? "Daftar bukti" : "Evidence trail"}
              </span>
              {(selectedSubtask.evidences?.length ?? 0) === 0 ? (
                <p className="text-[12px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                  {isId ? "Belum ada bukti dilampirkan." : "No evidence attached yet."}
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {selectedSubtask.evidences?.map((ev) => (
                    <li
                      key={ev.id}
                      className="p-2.5 rounded-xl border border-light-border dark:border-dark-border flex items-center justify-between gap-2 text-[12px]"
                    >
                      {ev.url ? (
                        <a
                          href={ev.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-baton-amber-light dark:text-baton-amber hover:underline truncate"
                        >
                          {ev.label}
                        </a>
                      ) : (
                        <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                          {ev.label}
                        </span>
                      )}
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                          {ev.addedAt}
                        </span>
                        {selectedSubtask.holderId === currentUser.id &&
                          selectedSubtask.status !== "done" && (
                            <button
                              type="button"
                              aria-label={isId ? "Hapus bukti" : "Remove evidence"}
                              onClick={() => deleteSubtaskEvidence(selectedSubtask.id, ev.id)}
                              className="text-[11px] text-status-overdue hover:underline"
                            >
                              ✕
                            </button>
                          )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {selectedSubtask.holderId === currentUser.id &&
                selectedSubtask.status !== "done" && (
                  <form onSubmit={handleAddEvidence} noValidate className="flex flex-col gap-2 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        value={newEvLabel}
                        onChange={(e) => {
                          setNewEvLabel(e.target.value);
                          if (evError) setEvError("");
                        }}
                        placeholder={
                          isId ? "Judul (mis. Draft Bab 1 / ERD)" : "Title (e.g. Chapter 1 / ERD)"
                        }
                        className="h-8 px-2.5 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[12px]"
                      />
                      <input
                        value={newEvUrl}
                        onChange={(e) => {
                          setNewEvUrl(e.target.value);
                          if (evError) setEvError("");
                        }}
                        placeholder={isId ? "Tautan (opsional)" : "Link (optional)"}
                        className="h-8 px-2.5 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[12px]"
                      />
                    </div>
                    {evError && (
                      <span className="text-[11px] text-status-overdue">{evError}</span>
                    )}
                    <button
                      type="submit"
                      className="self-start h-7 px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                    >
                      {isId ? "+ Tambah bukti" : "+ Add evidence"}
                    </button>
                  </form>
                )}
            </div>

            {selectedSubtask.handoverNote && (
              <div className="flex flex-col gap-1">
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId ? "Catatan serah terima" : "Handover note"}
                </span>
                <p className="text-[13px] p-3 rounded-xl bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border">
                  {selectedSubtask.handoverNote}
                </p>
              </div>
            )}

            {/* History timeline (A6) */}
            {(selectedSubtask.history?.length ?? 0) > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId ? "Riwayat" : "History"}
                </span>
                <ul className="flex flex-col gap-1.5 text-[12px]">
                  {selectedSubtask.history?.map((h) => (
                    <li key={h.id} className="flex items-start justify-between gap-2">
                      <span>
                        <strong>{h.actor}</strong>{" "}
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {h.action}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary shrink-0">
                        {h.timestamp}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-auto pt-4 border-t border-light-border dark:border-dark-border flex items-center gap-2">
              {selectedSubtask.holderId === currentUser.id &&
                (selectedSubtask.status === "holding" ||
                  selectedSubtask.status === "returned") && (
                  isLastSubtask ? (
                    <button
                      type="button"
                      onClick={() => {
                        submitToLecturer(selectedSubtask.id);
                        setSelectedSubtaskId(null);
                      }}
                      className="flex-1 h-9 rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium"
                    >
                      {isId ? "Kirim ke dosen" : "Submit to lecturer"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openHandoverFor(selectedSubtask)}
                      className="flex-1 h-9 rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium"
                    >
                      {isId ? "Serahkan estafet" : "Hand over baton"}
                    </button>
                  )
                )}
            </div>
          </div>
        </div>
      )}

      {/* Hand Over Baton Modal (A2: locked subtask + auto next recipient) */}
      {handoverOpen && lockedSubtask && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm overscroll-contain"
          onClick={() => setHandoverOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-[480px] max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border glass-elevated p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">
                {isId ? "Serahkan estafet" : "Hand over the baton"}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setHandoverOpen(false)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleHandoverSubmit} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Sub-tugas (terkunci)" : "Sub-task (locked)"}
                </label>
                <div className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-surface-elevated dark:bg-dark-surface-elevated text-[13px] flex items-center font-medium">
                  {lockedSubtask.order}. {lockedSubtask.title}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[13px] font-medium">
                    {isId ? "Serahkan ke" : "Hand over to"}
                  </label>
                  <button
                    type="button"
                    onClick={() => setAllowChangeRecipient((v) => !v)}
                    className="text-[12px] text-baton-amber-light dark:text-baton-amber hover:underline"
                  >
                    {allowChangeRecipient
                      ? isId
                        ? "Kunci otomatis"
                        : "Use default"
                      : isId
                      ? "Ganti penerima"
                      : "Change recipient"}
                  </button>
                </div>
                {allowChangeRecipient && recipientMeta ? (
                  <SelectField
                    ariaLabel={isId ? "Serahkan ke" : "Hand over to"}
                    className="w-full"
                    value={toMemberId}
                    onValueChange={setToMemberId}
                    options={recipientMeta.eligibleMembers.map((m) => ({
                      value: m.id,
                      label: `${m.name} (${m.roleLabel})`,
                    }))}
                  />
                ) : (
                  <div className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-surface-elevated dark:bg-dark-surface-elevated text-[13px] flex items-center justify-between">
                    <span>
                      {group.members.find((m) => m.id === toMemberId)?.name ?? "Next teammate"}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isId ? "Otomatis di rantai" : "Next in chain"}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Judul / apa yang dikerjakan (opsional)" : "Work title / deliverable (optional)"}
                </label>
                <input
                  value={workTitle}
                  onChange={(e) => {
                    setWorkTitle(e.target.value);
                    if (handoverError) setHandoverError("");
                  }}
                  placeholder={
                    isId
                      ? "Contoh: Draft Bab 1 / Skema SQL / Slide Presentasi"
                      : "e.g. Chapter 1 Draft / SQL Schema / Presentation Slides"
                  }
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Tautan pendukung / file (opsional)" : "Supporting link / file (optional)"}
                </label>
                <input
                  value={evidenceUrl}
                  onChange={(e) => {
                    setEvidenceUrl(e.target.value);
                    if (handoverError) setHandoverError("");
                  }}
                  placeholder={
                    isId
                      ? "https://drive.google.com/... · docs · canva · github (opsional)"
                      : "https://drive.google.com/... · docs · canva · github (optional)"
                  }
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[12px]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Apa yang sudah dikerjakan & catatan estafet" : "Work details & handover note"}
                </label>
                <textarea
                  rows={3}
                  value={handoverNote}
                  onChange={(e) => {
                    setHandoverNote(e.target.value);
                    if (handoverError) setHandoverError("");
                  }}
                  placeholder={
                    isId
                      ? "Jelaskan apa yang sudah dikerjakan dan hal yang perlu dilanjutkan oleh rekan berikutnya..."
                      : "Describe what you completed and what the next holder should check or continue..."
                  }
                  className="p-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                />
              </div>

              {handoverError && (
                <span className="text-[12px] text-status-overdue">{handoverError}</span>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setHandoverOpen(false)}
                  className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
                >
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium"
                >
                  {isId ? "Kirim estafet" : "Send baton"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Inactive Member Drawer (E1 + B3) */}
      {reportOpen && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-[60] flex justify-end bg-black/40 backdrop-blur-xs overscroll-contain"
          onClick={() => setReportOpen(false)}
        >
          <div
            className="animate-drawer-right w-full max-w-[440px] h-[100dvh] glass-elevated border-l flex flex-col overflow-hidden overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 pt-5 pb-3 border-b border-light-border dark:border-dark-border flex items-center justify-between shrink-0">
              <h2 className="text-[16px] font-semibold">
                {isId ? "Laporkan anggota tidak aktif" : "Report inactive member"}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setReportOpen(false)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>

            <form
              id="report-inactive-form"
              onSubmit={handleReportSubmit}
              noValidate
              className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4"
            >
              <p className="text-[12px] p-3 rounded-xl bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isId
                  ? `Hanya dosen (Dr. Sari Wulandari) yang melihat identitas pelapor. ${reportTarget.split(" ")[0]} hanya tahu ada laporan, bukan siapa yang melapor.`
                  : `Only Dr. Sari Wulandari sees who reported. ${reportTarget.split(" ")[0]} only knows a report was filed, not who submitted it.`}
              </p>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Anggota kelompok" : "Teammate"}
                </label>
                <SelectField
                  ariaLabel={isId ? "Anggota kelompok" : "Teammate"}
                  className="w-full"
                  value={reportTarget}
                  onValueChange={setReportTarget}
                  options={otherMembers.map((m) => ({
                    value: m.name,
                    label: m.name,
                  }))}
                />
              </div>

              {targetActiveTask && (
                <div className="p-3 rounded-xl border border-status-overdue/30 bg-status-overdue/[0.05] text-[12px] flex flex-col gap-0.5">
                  <span className="font-medium text-status-overdue">
                    {isId ? "Fakta otomatis:" : "Auto-detected facts:"}
                  </span>
                  <span>
                    {isId ? "Memegang" : "Holding"} <strong>{targetActiveTask.title}</strong> ·{" "}
                    {isId
                      ? localizeDateText(
                          targetActiveTask.updatedAt
                            .replace(/Overdue/i, "Terlambat")
                            .replace(/inactive since/i, "Tidak aktif sejak"),
                          state.lang
                        )
                      : targetActiveTask.updatedAt}
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-medium">
                  {isId ? "Kategori alasan" : "Reason categories"}
                </span>
                <div className="grid grid-cols-2 gap-2 text-[12px]">
                  {(isId
                    ? ["Tidak ada progres", "Tidak membalas chat", "Tidak datang rapat", "Lainnya"]
                    : ["No progress", "Unresponsive in chat", "Missed meetings", "Other"]
                  ).map((opt) => {
                    const checked = reportChecks.includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`px-2.5 py-2 rounded-lg border cursor-pointer flex items-center gap-2 ${
                          checked
                            ? "border-baton-amber bg-baton-amber/10"
                            : "border-light-border dark:border-dark-border"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setReportChecks((prev) =>
                              checked ? prev.filter((x) => x !== opt) : [...prev, opt]
                            )
                          }
                          className="accent-baton-amber"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[13px] font-medium">
                    {isId ? "Detail & konteks (min. 30 karakter)" : "Reason & context (min. 30 chars)"}
                  </label>
                  <span className="font-mono text-[11px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                    {reportReason.trim().length}/30
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={reportReason}
                  onChange={(e) => {
                    setReportReason(e.target.value);
                    if (reportError) setReportError("");
                  }}
                  placeholder={
                    isId
                      ? "Jelaskan tenggat yang terlewat, serah terima yang tidak direspons, atau hambatan..."
                      : "Describe missed deadlines, unanswered handovers, or blockers..."
                  }
                  className={`p-3 rounded-lg border bg-light-background dark:bg-dark-background text-[13px] ${
                    reportError
                      ? "border-status-overdue"
                      : "border-light-border dark:border-dark-border"
                  }`}
                />
                {reportError && (
                  <span className="text-[12px] text-status-overdue">{reportError}</span>
                )}
              </div>

              <div className="p-2.5 rounded-lg border border-light-border dark:border-dark-border text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isId
                  ? `Akan dilampirkan otomatis: log aktivitas ${reportTarget}`
                  : `Auto-attached: activity log for ${reportTarget}`}
              </div>
            </form>

            <div className="sticky bottom-0 shrink-0 px-6 py-3 border-t border-light-border dark:border-dark-border bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
              >
                {isId ? "Batal" : "Cancel"}
              </button>
              <button
                type="submit"
                form="report-inactive-form"
                className="h-9 px-4 rounded-xl bg-status-overdue text-white text-[13px] font-medium"
              >
                {isId ? "Kirim laporan" : "Submit report"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function GroupWorkspacePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <GroupWorkspaceContent />
    </Suspense>
  );
}
