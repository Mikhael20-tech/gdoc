"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { StatusDot } from "@/components/StatusDot";
import { useApp } from "@/lib/store";

export default function IncomingHandoversPage() {
  const { state, currentUser, acceptHandover, returnHandover } = useApp();
  const isId = state.lang === "ID";
  const [returningId, setReturningId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [returnError, setReturnError] = useState("");

  const pending = state.handovers.filter(
    (h) => h.status === "pending" && h.toId === currentUser.id
  );
  const returnedToMe = state.handovers.filter(
    (h) => h.status === "returned" && h.fromId === currentUser.id
  );
  const pendingOthers = state.handovers.filter(
    (h) => h.status === "pending" && h.toId !== currentUser.id
  );
  const history = state.handovers.filter((h) => h.status !== "pending");

  const handleReturn = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!returnReason.trim()) {
      setReturnError(
        isId
          ? "Alasan pengembalian wajib diisi."
          : "Please enter a reason before returning."
      );
      return;
    }
    returnHandover(id, returnReason.trim());
    setReturningId(null);
    setReturnReason("");
    setReturnError("");
  };

  return (
    <AppShell breadcrumb={isId ? "Serah terima" : "Handovers"}>
      <section className="flex flex-col gap-1 pb-4 border-b border-light-border dark:border-dark-border">
        <h1 className="text-[24px] font-semibold tracking-tight">
          {isId ? "Serah terima masuk" : "Incoming handovers"}
        </h1>
        <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isId
            ? "Tinjau bukti terlampir sebelum menerima estafet atau mengembalikannya dengan catatan."
            : "Review attached evidence before accepting the baton or returning it with a note."}
        </p>
      </section>

      {returnedToMe.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold text-status-returned">
            {isId ? "Dikembalikan ke kamu" : "Returned to you"}
          </h2>
          {returnedToMe.map((ho) => (
            <div
              key={ho.id}
              className="bento-card rounded-3xl border border-status-returned/40 bg-status-returned/[0.05] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex flex-col gap-1">
                <span className="font-semibold text-[14px]">{ho.subtaskTitle}</span>
                <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId ? "Catatan dari" : "Note from"} {ho.toName}: &ldquo;{ho.returnReason}&rdquo;
                </span>
              </div>
              <Link
                href="/student/workspace"
                className="min-h-[36px] px-4 inline-flex items-center rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium shrink-0"
              >
                {isId ? "Perbaiki & kirim ulang →" : "Fix & resubmit →"}
              </Link>
            </div>
          ))}
        </section>
      )}

      {pending.length === 0 ? (
        <div className="bento-card rounded-3xl border p-8 text-center flex flex-col items-center gap-2">
          <span className="text-[14px] font-medium">
            {isId ? "Tidak ada serah terima untukmu" : "No pending handovers for you"}
          </span>
          <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? `Belum ada estafet yang menunggu persetujuan ${currentUser.name.split(" ")[0]}.`
              : `No batons are currently waiting for ${currentUser.name.split(" ")[0]}'s acceptance.`}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {pending.map((ho, idx) => (
            <div
              key={ho.id}
              style={{ animationDelay: `${idx * 60}ms` }}
              className="animate-fade-up bento-card glass-card-hover rounded-3xl border p-6 flex flex-col gap-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {ho.groupName} · {ho.courseCode} · {isId ? "Dikirim" : "Sent"} {ho.sentAt}
                  </span>
                  <h2 className="text-[16px] font-semibold">{ho.subtaskTitle}</h2>
                  <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isId ? "Dari" : "From"}{" "}
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {ho.fromName}
                    </strong>{" "}
                    →{" "}
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {ho.toName}
                    </strong>
                  </span>
                </div>
                <StatusDot status="handover_pending" lang={state.lang} />
              </div>

              <p className="text-[13px] p-3 rounded-xl bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border">
                {ho.note}
              </p>

              {(ho.evidenceLabel || ho.evidenceUrl) && (
                <div className="text-[12px] flex flex-wrap items-center gap-2">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isId ? "Hasil kerja / Bukti:" : "Deliverable / Evidence:"}
                  </span>
                  {ho.evidenceLabel && (
                    <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                      {ho.evidenceLabel}
                    </span>
                  )}
                  {ho.evidenceUrl && (
                    <a
                      href={ho.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-baton-amber-light dark:text-baton-amber hover:underline break-all"
                    >
                      {ho.evidenceUrl}
                    </a>
                  )}
                </div>
              )}

              {returningId === ho.id ? (
                <form
                  onSubmit={(e) => handleReturn(e, ho.id)}
                  noValidate
                  className="flex flex-col gap-3 pt-2 border-t border-light-border dark:border-dark-border"
                >
                  <label className="text-[13px] font-medium">
                    {isId
                      ? "Apa yang perlu diperbaiki sebelum bisa diterima?"
                      : "What needs to be fixed before you can accept?"}
                  </label>
                  <textarea
                    rows={2}
                    value={returnReason}
                    onChange={(e) => {
                      setReturnReason(e.target.value);
                      if (returnError) setReturnError("");
                    }}
                    placeholder={
                      isId
                        ? "Contoh: Foreign key pada loan_items.book_id belum terhubung..."
                        : "e.g. Missing foreign key on loan_items.book_id..."
                    }
                    className={`p-3 rounded-lg border bg-light-background dark:bg-dark-background text-[13px] ${
                      returnError
                        ? "border-status-overdue"
                        : "border-light-border dark:border-dark-border"
                    }`}
                  />
                  {returnError && (
                    <span className="text-[12px] text-status-overdue">{returnError}</span>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReturningId(null);
                        setReturnError("");
                      }}
                      className="h-8 px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px]"
                    >
                      {isId ? "Batal" : "Cancel"}
                    </button>
                    <button
                      type="submit"
                      className="h-8 px-3 rounded-lg bg-status-returned text-white text-[12px] font-medium"
                    >
                      {isId ? "Konfirmasi pengembalian" : "Confirm return"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => acceptHandover(ho.id)}
                    className="h-9 px-4 rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium hover:opacity-90"
                  >
                    {isId ? "Terima estafet" : "Accept baton"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReturningId(ho.id);
                      setReturnError("");
                    }}
                    className="h-9 px-4 rounded-xl border border-light-border dark:border-dark-border text-[13px] hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                  >
                    {isId ? "Kembalikan dengan catatan" : "Return with note"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pendingOthers.length > 0 && (
        <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold">
            {isId ? "Menunggu rekan setim" : "Waiting on teammates"}
          </h2>
          <div className="divide-y divide-light-border dark:divide-dark-border">
            {pendingOthers.map((ho) => (
              <div key={ho.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-[13px] font-medium">{ho.subtaskTitle}</span>
                  <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {ho.fromName} → {ho.toName} · {isId ? "Dikirim" : "Sent"} {ho.sentAt}
                  </span>
                </div>
                <StatusDot
                  status="handover_pending"
                  lang={state.lang}
                  customLabel={
                    isId
                      ? `Menunggu ${ho.toName.split(" ")[0]}`
                      : `Waiting for ${ho.toName.split(" ")[0]}`
                  }
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="bento-card rounded-3xl border p-6 flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold">
            {isId ? "Keputusan terakhir" : "Recent decisions"}
          </h2>
          <div className="divide-y divide-light-border dark:divide-dark-border">
            {history.map((h) => (
              <div key={h.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="text-[13px] font-medium">{h.subtaskTitle}</span>
                  <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {h.fromName} → {h.toName}
                    {h.returnReason ? ` · "${h.returnReason}"` : ""}
                  </span>
                </div>
                <StatusDot
                  status={h.status === "accepted" ? "done" : "returned"}
                  lang={state.lang}
                  customLabel={
                    h.status === "accepted"
                      ? isId
                        ? "Diterima"
                        : "Accepted"
                      : isId
                      ? "Dikembalikan"
                      : "Returned"
                  }
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
