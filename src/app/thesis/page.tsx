"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { StatusDot } from "@/components/StatusDot";
import { INITIAL_STATE } from "@/lib/mock-data";
import { useApp } from "@/lib/store";
import { SubtaskStatus, ThesisChapter, ThesisChapterStatus } from "@/lib/types";
import { localizeDateText } from "@/lib/utils";

function mapThesisStatusToSubtask(status: ThesisChapterStatus): SubtaskStatus {
  switch (status) {
    case "approved":
      return "done";
    case "in_review":
      return "handover_pending";
    case "drafting":
      return "holding";
    case "revision":
      return "returned";
    default:
      return "waiting";
  }
}

function ThesisContent() {
  const searchParams = useSearchParams();
  const reviewChapterId = searchParams.get("review");

  const {
    state,
    currentUser,
    submitThesisChapter,
    approveThesisChapter,
    returnThesisChapter,
    showToast,
  } = useApp();
  const isId = state.lang === "ID";

  const chapters: ThesisChapter[] =
    state.thesisChapters && state.thesisChapters.length > 0
      ? state.thesisChapters
      : INITIAL_STATE.thesisChapters ?? [];

  const isAdvisorView = currentUser.role === "lecturer" || Boolean(reviewChapterId);

  const [submitModalChapter, setSubmitModalChapter] = useState<ThesisChapter | null>(
    null
  );
  const [draftLabel, setDraftLabel] = useState("");
  const [draftUrl, setDraftUrl] = useState("");
  const [studentNote, setStudentNote] = useState("");
  const [submitError, setSubmitError] = useState("");

  const [reviewingId, setReviewingId] = useState<string | null>(reviewChapterId);
  const [advisorNote, setAdvisorNote] = useState("");
  const [reviewError, setReviewError] = useState("");

  const approvedCount = chapters.filter((c) => c.status === "approved").length;
  const inReviewCount = chapters.filter((c) => c.status === "in_review").length;
  const progressPct =
    chapters.length > 0 ? Math.round((approvedCount / chapters.length) * 100) : 0;

  const statusLabel = (st: ThesisChapterStatus) => {
    if (isId) {
      return st === "approved"
        ? "Disetujui"
        : st === "in_review"
        ? "Ditinjau pembimbing"
        : st === "drafting"
        ? "Sedang ditulis"
        : st === "revision"
        ? "Perlu revisi"
        : "Menunggu";
    }
    return st === "approved"
      ? "Approved"
      : st === "in_review"
      ? "In advisor review"
      : st === "drafting"
      ? "Drafting"
      : st === "revision"
      ? "Revision needed"
      : "Waiting";
  };

  const handleOpenSubmit = (ch: ThesisChapter) => {
    setSubmitModalChapter(ch);
    setDraftLabel(ch.draftLabel ?? `Bab${ch.order}_Draft_v1.pdf`);
    setDraftUrl(ch.draftUrl ?? "https://docs.google.com/document/d/thesis-draft");
    setStudentNote("");
    setSubmitError("");
  };

  const handleSubmitDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitModalChapter) return;
    if (!draftUrl.trim() || !studentNote.trim()) {
      setSubmitError(
        isId
          ? "Tautan draf dan catatan untuk pembimbing wajib diisi."
          : "Draft link and note for advisor are required."
      );
      return;
    }
    submitThesisChapter({
      chapterId: submitModalChapter.id,
      draftUrl: draftUrl.trim(),
      draftLabel: draftLabel.trim() || `Chapter_${submitModalChapter.order}.pdf`,
      studentNote: studentNote.trim(),
    });
    setSubmitModalChapter(null);
  };

  const handleReturnChapter = (chapterId: string) => {
    if (!advisorNote.trim()) {
      setReviewError(
        isId
          ? "Catatan revisi wajib diisi sebelum mengembalikan bab."
          : "Please enter a revision note before returning."
      );
      return;
    }
    returnThesisChapter(chapterId, advisorNote.trim());
    setReviewingId(null);
    setAdvisorNote("");
    setReviewError("");
  };

  const copyAdvisorLink = (chapterId: string) => {
    const url = `${window.location.origin}/thesis?review=${chapterId}`;
    navigator.clipboard?.writeText(url);
    showToast(
      isId
        ? "Tautan persetujuan dosen (tanpa login) disalin"
        : "No-login advisor review link copied"
    );
  };

  return (
    <AppShell
      breadcrumb={
        isId ? "Bimbingan skripsi · Fase 2" : "Thesis supervision · Phase 2"
      }
    >
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-light-border dark:border-dark-border">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-baton-amber/15 text-baton-amber-light dark:text-baton-amber font-medium">
              {isId ? "FASE 2 · AKTIF" : "PHASE 2 · LIVE"}
            </span>
          </div>
          <h1 className="text-[24px] font-semibold tracking-tight">
            {isId
              ? "Bimbingan skripsi & tugas akhir"
              : "Thesis & final-year supervision"}
          </h1>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? "Raka Pratama · Pembimbing: Dr. Sari Wulandari · Judul: Sistem Pelacakan Estafet Tugas Kelompok"
              : "Raka Pratama · Advisor: Dr. Sari Wulandari · Topic: Relay Baton Group Task Tracking System"}
          </p>
        </div>
      </section>

      {reviewChapterId && (
        <section className="bento-card rounded-3xl border border-baton-amber/40 bg-baton-amber/[0.06] p-4 flex items-center justify-between gap-4">
          <div className="text-[13px]">
            <strong>
              {isId
                ? "Mode Tinjauan Dosen (Tanpa Login):"
                : "No-Login Advisor Review Mode:"}
            </strong>{" "}
            {isId
              ? "Anda membuka tautan persetujuan langsung untuk meninjau draf bab mahasiswa."
              : "You opened a direct advisor approval link to review and approve or return this chapter."}
          </div>
        </section>
      )}

      {/* Bento KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-2">
          <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId ? "Bab disetujui" : "Chapters approved"}
          </span>
          <span className="text-[30px] font-bold tracking-tight tabular-nums leading-none">
            {approvedCount}{" "}
            <span className="text-[16px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              / {chapters.length}
            </span>
          </span>
        </div>

        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-2">
          <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId ? "Ditinjau pembimbing" : "In advisor review"}
          </span>
          <span className="text-[30px] font-bold tracking-tight text-baton-amber-light dark:text-baton-amber tabular-nums leading-none">
            {inReviewCount}
          </span>
        </div>

        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-2">
          <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId ? "Progres skripsi" : "Thesis progress"}
          </span>
          <span className="text-[30px] font-bold tracking-tight tabular-nums leading-none">
            {progressPct}%
          </span>
        </div>

        <div className="bento-card glass-card-hover rounded-3xl border p-5 flex flex-col gap-2">
          <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId ? "Dosen pembimbing" : "Thesis advisor"}
          </span>
          <span className="text-[15px] font-semibold leading-snug pt-1">
            Dr. Sari Wulandari
          </span>
        </div>
      </section>

      {/* Chapter Relay List */}
      <section className="bento-card rounded-3xl border p-6 flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">
              {isId ? "Rantai estafet bab skripsi" : "Thesis chapter relay chain"}
            </h2>
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {approvedCount}/{chapters.length} {isId ? "selesai" : "approved"}
            </span>
          </div>

          {/* 5-Chapter Mini Stepper */}
          <div className="grid grid-cols-5 gap-2">
            {chapters.map((ch) => {
              const barColor =
                ch.status === "approved"
                  ? "bg-status-done"
                  : ch.status === "in_review" || ch.status === "drafting"
                  ? "bg-baton-amber"
                  : ch.status === "revision"
                  ? "bg-status-returned"
                  : "bg-light-border dark:bg-dark-border";
              return (
                <div key={`step-${ch.id}`} className="flex flex-col gap-1.5">
                  <div className={`h-1.5 rounded-full transition-all duration-300 ${barColor}`} />
                  <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {isId ? `Bab ${ch.order}` : `Ch. ${ch.order}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col divide-y divide-light-border dark:divide-dark-border">
          {chapters.map((ch) => {
            const canStudentSubmit =
              !isAdvisorView &&
              (ch.status === "drafting" || ch.status === "revision");
            const canAdvisorReview =
              isAdvisorView && ch.status === "in_review";

            const localizedUpdated = !isId
              ? ch.updatedAt
              : ch.updatedAt
                  .replace(/^Waiting for Chapter (\d+) approval$/, "Menunggu persetujuan Bab $1")
                  .replace(/^Waiting on Chapter (\d+)$/, "Menunggu Bab $1")
                  .replace("Submitted just now", "Baru saja dikirim")
                  .replace("Approved just now", "Baru saja disetujui")
                  .replace("Unlocked for drafting", "Terbuka untuk ditulis")
                  .replace("Revision requested", "Perlu revisi")
                  .replace(/Dec/g, "Des");

            return (
              <div
                key={ch.id}
                className="py-4 first:pt-2 last:pb-1 flex flex-col gap-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-xl border border-light-border dark:border-dark-border bg-light-surface-elevated/70 dark:bg-dark-surface-elevated/70 font-mono text-[12px] font-medium inline-flex items-center justify-center shrink-0 mt-0.5">
                      0{ch.order}
                    </span>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-semibold">
                          {isId ? ch.titleId : ch.titleEn}
                        </span>
                        <StatusDot
                          status={mapThesisStatusToSubtask(ch.status)}
                          lang={state.lang}
                          customLabel={statusLabel(ch.status)}
                        />
                      </div>
                      <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isId ? "Tenggat" : "Due"} {localizeDateText(ch.dueDate, state.lang)} ·{" "}
                        {localizedUpdated}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {ch.status === "in_review" && !isAdvisorView && (
                      <button
                        type="button"
                        onClick={() => copyAdvisorLink(ch.id)}
                        className="h-8 px-3 rounded-xl border border-light-border dark:border-dark-border text-[12px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                      >
                        {isId
                          ? "Salin tautan tinjauan dosen"
                          : "Copy advisor review link"}
                      </button>
                    )}

                    {canStudentSubmit && (
                      <button
                        type="button"
                        onClick={() => handleOpenSubmit(ch)}
                        className="h-8 px-3.5 rounded-xl bg-baton-amber text-on-baton-amber text-[12px] font-medium hover:opacity-90"
                      >
                        {ch.status === "revision"
                          ? isId
                            ? "Kirim revisi ke pembimbing"
                            : "Resubmit to advisor"
                          : isId
                          ? "Kirim draf ke pembimbing"
                          : "Submit draft to advisor"}
                      </button>
                    )}

                    {canAdvisorReview && reviewingId !== ch.id && (
                      <>
                        <button
                          type="button"
                          onClick={() => approveThesisChapter(ch.id, advisorNote)}
                          className="h-8 px-3.5 rounded-xl bg-baton-amber text-on-baton-amber text-[12px] font-medium hover:opacity-90"
                        >
                          {isId ? "Setujui bab" : "Approve chapter"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReviewingId(ch.id);
                            setReviewError("");
                          }}
                          className="h-8 px-3 rounded-xl border border-light-border dark:border-dark-border text-[12px]"
                        >
                          {isId ? "Minta revisi" : "Request revision"}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {(ch.studentNote || ch.draftUrl || ch.advisorNote) && (
                  <div className="sm:ml-10 p-3.5 rounded-2xl border border-light-border dark:border-dark-border bg-light-surface-elevated/60 dark:bg-dark-surface-elevated/50 flex flex-col gap-1.5 text-[12px]">
                    {ch.draftUrl && (
                      <div>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant mr-2">
                          {isId ? "Draf:" : "Draft:"}
                        </span>
                        <a
                          href={ch.draftUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-baton-amber-light dark:text-baton-amber hover:underline"
                        >
                          {ch.draftLabel || ch.draftUrl}
                        </a>
                      </div>
                    )}
                    {ch.studentNote && (
                      <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <strong>{ch.studentName}:</strong> {ch.studentNote}
                      </p>
                    )}
                    {ch.advisorNote && (
                      <p className="text-light-on-surface dark:text-dark-on-surface">
                        <strong>{ch.advisorName}:</strong> {ch.advisorNote}
                      </p>
                    )}
                  </div>
                )}

                {canAdvisorReview && reviewingId === ch.id && (
                  <div className="pl-6 pt-2 flex flex-col gap-2 max-w-xl">
                    <textarea
                      rows={2}
                      value={advisorNote}
                      onChange={(e) => {
                        setAdvisorNote(e.target.value);
                        if (reviewError) setReviewError("");
                      }}
                      placeholder={
                        isId
                          ? "Tulis catatan revisi atau masukan untuk mahasiswa..."
                          : "Write revision notes or feedback for the student..."
                      }
                      className={`p-3 rounded-xl border bg-light-background dark:bg-dark-background text-[12px] ${
                        reviewError
                          ? "border-status-overdue"
                          : "border-light-border dark:border-dark-border"
                      }`}
                    />
                    {reviewError && (
                      <span className="text-[12px] text-status-overdue">
                        {reviewError}
                      </span>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => approveThesisChapter(ch.id, advisorNote)}
                        className="h-8 px-3.5 rounded-xl bg-baton-amber text-on-baton-amber text-[12px] font-medium"
                      >
                        {isId ? "Setujui bab" : "Approve chapter"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReturnChapter(ch.id)}
                        className="h-8 px-3 rounded-xl bg-status-returned text-white text-[12px] font-medium"
                      >
                        {isId ? "Kembalikan untuk revisi" : "Return for revision"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewingId(null)}
                        className="h-8 px-3 rounded-xl border border-light-border dark:border-dark-border text-[12px]"
                      >
                        {isId ? "Batal" : "Cancel"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Submit Draft Modal */}
      {submitModalChapter && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm overscroll-contain"
          onClick={() => setSubmitModalChapter(null)}
        >
          <div
            className="animate-modal-pop w-full max-w-[480px] max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border glass-elevated p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">
                {isId ? "Kirim draf ke pembimbing" : "Submit draft to advisor"}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSubmitModalChapter(null)}
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitDraft} noValidate className="flex flex-col gap-4">
              <div className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-surface-elevated dark:bg-dark-surface-elevated text-[13px] flex items-center font-medium">
                {isId ? submitModalChapter.titleId : submitModalChapter.titleEn}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Nama dokumen" : "Document label"}
                </label>
                <input
                  value={draftLabel}
                  onChange={(e) => setDraftLabel(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Tautan Google Docs / PDF *" : "Google Docs / PDF link *"}
                </label>
                <input
                  value={draftUrl}
                  onChange={(e) => {
                    setDraftUrl(e.target.value);
                    if (submitError) setSubmitError("");
                  }}
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background font-mono text-[12px]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Catatan untuk pembimbing *" : "Note for advisor *"}
                </label>
                <textarea
                  rows={3}
                  value={studentNote}
                  onChange={(e) => {
                    setStudentNote(e.target.value);
                    if (submitError) setSubmitError("");
                  }}
                  placeholder={
                    isId
                      ? "Ringkas bagian yang baru ditambahkan atau diperbaiki..."
                      : "Summarize updates or sections to review..."
                  }
                  className="p-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px]"
                />
              </div>

              {submitError && (
                <span className="text-[12px] text-status-overdue">{submitError}</span>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmitModalChapter(null)}
                  className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px]"
                >
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium"
                >
                  {isId ? "Kirim ke pembimbing" : "Send to advisor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function ThesisPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <ThesisContent />
    </Suspense>
  );
}
