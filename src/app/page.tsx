"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { BatonChain } from "@/components/BatonChain";

export default function LandingPage() {
  const router = useRouter();
  const { state, toggleTheme, toggleLang, switchUser } = useApp();
  const isId = state.lang === "ID";

  const orionSubtasks = state.subtasks.filter((s) => s.groupId === "g-orion");

  const enterAs = (userId: string, path: string) => {
    switchUser(userId);
    router.push(path);
  };

  return (
    <div className="min-h-screen flex flex-col relative bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background overflow-x-hidden">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] border-b glass px-3 sm:px-8 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0">
            <path d="M3 11L11 3M5.5 3.5L12.5 10.5" strokeLinecap="round" />
            <circle cx="12" cy="4" r="1.5" fill="currentColor" stroke="none" />
          </svg>
          <span className="text-[14px] sm:text-[15px] font-semibold tracking-tight truncate">
            AcademiaFlow
          </span>
          <span className="hidden md:inline-flex ml-2 px-2 py-0.5 rounded-lg border border-light-border dark:border-dark-border text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
            {isId ? "Pelacak Estafet Tugas" : "Relay Baton Tracker"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            className="min-h-[32px] px-1.5 sm:px-2 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            {state.lang}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            {state.theme === "dark" ? (
              <svg key="sun" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="animate-icon-in">
                <circle cx="8" cy="8" r="3.5" />
                <path d="M8 1.5V3M8 13V14.5M1.5 8H3M13 8H14.5M3.4 3.4L4.5 4.5M11.5 11.5L12.6 12.6M12.6 3.4L11.5 4.5M4.5 11.5L3.4 12.6" strokeLinecap="round" />
              </svg>
            ) : (
              <svg key="moon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="animate-icon-in">
                <path d="M13.2 9.8A5.5 5.5 0 016.2 2.8a5.5 5.5 0 107 7z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
          <Link
            href="/auth/sign-in"
            className="min-h-[32px] px-2.5 sm:px-3 inline-flex items-center rounded-xl border border-light-border dark:border-dark-border text-[12px] sm:text-[13px] font-medium whitespace-nowrap hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
          >
            {isId ? "Masuk" : "Sign in"}
          </Link>
          <Link
            href="/auth/sign-up"
            className="min-h-[32px] px-2.5 sm:px-3 inline-flex items-center rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] sm:text-[13px] font-medium whitespace-nowrap hover:opacity-90"
          >
            {isId ? "Mulai" : "Get started"}
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 max-w-[1040px] mx-auto w-full px-4 sm:px-8 py-14 flex flex-col gap-12">
        <section className="animate-fade-up flex flex-col gap-5 max-w-[700px]">
          <span className="font-mono text-[12px] text-baton-amber-light dark:text-baton-amber">
            Telkom University Surabaya · IF2240 Demo
          </span>
          <h1 className="text-[34px] sm:text-[42px] font-semibold tracking-tight leading-[1.15]">
            {isId
              ? "Tahu siapa yang memegang estafet di setiap proyek kelompok."
              : "Know who holds the baton in every university group project."}
          </h1>
          <p className="text-[15px] leading-6 text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isId
              ? "AcademiaFlow menggantikan grup chat yang kabur dengan rantai estafet yang jelas. Setiap sub-tugas memiliki satu pemegang yang bertanggung jawab, tenggat, dan jejak bukti. Serah-terima harus diterima, dan dosen melihat linimasa kontribusi yang nyata."
              : "AcademiaFlow replaces vague group chats with an explicit relay chain. Every sub-task has one accountable holder, a due date, and an evidence trail. Handovers must be accepted, and lecturers see real contribution timelines."}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => enterAs("u-raka", "/student")}
              className="min-h-[38px] px-4 rounded-xl bg-baton-amber text-on-baton-amber text-[13px] font-medium hover:opacity-90"
            >
              {isId ? "Demo sebagai Mahasiswa (Raka)" : "Demo as Student (Raka)"}
            </button>
            <button
              type="button"
              onClick={() => enterAs("u-nadia", "/student/handovers")}
              className="min-h-[38px] px-4 rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
            >
              {isId
                ? "Coba sebagai Nadia — terima estafet"
                : "Demo as Nadia — accept handover"}
            </button>
            <button
              type="button"
              onClick={() => enterAs("u-sari", "/lecturer")}
              className="min-h-[38px] px-4 rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
            >
              {isId ? "Demo sebagai Dosen (Dr. Sari)" : "Demo as Lecturer (Dr. Sari)"}
            </button>
          </div>
        </section>

        {/* Live Relay Preview */}
        <section
          className="animate-fade-up bento-card glass-card-hover rounded-3xl border p-6 flex flex-col gap-5"
          style={{ animationDelay: "90ms" }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-light-border dark:border-dark-border">
            <div className="flex flex-col gap-0.5">
              <span className="text-[14px] font-semibold">
                Team Orion — Final Project: Campus Library System
              </span>
              <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                IF2240 · Database Systems · {isId ? "Tenggat 20 Des 2026" : "Due 20 Dec 2026"}
              </span>
            </div>
            <Link
              href="/student/workspace"
              onClick={() => switchUser("u-raka")}
              className="text-[13px] font-medium text-baton-amber-light dark:text-baton-amber hover:underline"
            >
              {isId ? "Buka ruang kelompok →" : "Open workspace →"}
            </Link>
          </div>

          <BatonChain subtasks={orionSubtasks} />
        </section>

        {/* 4-step How it works (G4) */}
        <section className="flex flex-col gap-4">
          <h2 className="text-[18px] font-semibold tracking-tight">
            {isId ? "Cara kerja" : "How it works"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(isId
              ? [
                  { n: "01", title: "Pegang 1 sub-tugas", desc: "Setiap sub-tugas hanya dipegang satu mahasiswa pada satu waktu." },
                  { n: "02", title: "Lampirkan bukti", desc: "Sertakan tautan PR GitHub, Figma, atau Drive sebelum menyerahkan." },
                  { n: "03", title: "Terima atau kembalikan", desc: "Rekan berikutnya meninjau bukti sebelum menerima estafet." },
                  { n: "04", title: "Pantau otomatis", desc: "Dosen melihat kontribusi nyata, kelompok macet, dan laporan privat." },
                ]
              : [
                  { n: "01", title: "Hold one sub-task", desc: "Each sub-task has a single accountable student holder at a time." },
                  { n: "02", title: "Attach evidence", desc: "Include a GitHub PR, Figma, or Drive link before handing over." },
                  { n: "03", title: "Accept or return", desc: "The next teammate verifies the deliverable before taking the baton." },
                  { n: "04", title: "Lecturer visibility", desc: "Lecturers spot stalled groups early and audit real contributions." },
                ]
            ).map((step) => (
              <div key={step.n} className="bento-card rounded-3xl border p-5 flex flex-col gap-2">
                <span className="font-mono text-[12px] text-baton-amber-light dark:text-baton-amber">
                  {step.n}
                </span>
                <h3 className="text-[14px] font-semibold">{step.title}</h3>
                <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Scope (G4) */}
        <section className="bento-card rounded-3xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[12px] text-baton-amber-light dark:text-baton-amber">
              {isId ? "CAKUPAN PRODUK" : "PRODUCT SCOPE"}
            </span>
            <p className="text-[14px] font-medium">
              {isId
                ? "Tersedia sekarang: tugas kelompok mata kuliah · Berikutnya (Fase 2): bimbingan skripsi / TA"
                : "Available now: course group projects · Next up (Phase 2): thesis / final-year supervision"}
            </p>
          </div>
          <Link
            href="/thesis"
            className="min-h-[34px] px-4 inline-flex items-center rounded-xl border border-light-border dark:border-dark-border text-[13px] font-medium shrink-0"
          >
            {isId ? "Lihat rencana Fase 2 →" : "Preview Phase 2 →"}
          </Link>
        </section>
      </main>
    </div>
  );
}
