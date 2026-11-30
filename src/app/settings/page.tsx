"use client";

import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";

export default function SettingsPage() {
  const router = useRouter();
  const {
    state,
    currentUser,
    dbStatus,
    setTheme,
    setLang,
    switchUser,
    resetDemoData,
  } = useApp();

  const isId = state.lang === "ID";

  return (
    <AppShell breadcrumb={isId ? "Pengaturan" : "Settings"}>
      <section className="flex flex-col gap-1 pb-4 border-b border-light-border dark:border-dark-border">
        <h1 className="text-[24px] font-semibold tracking-tight">
          {isId ? "Pengaturan & preferensi" : "Settings & preferences"}
        </h1>
        <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isId
            ? "Tampilan, bahasa, dan kontrol demo."
            : "Appearance, language, and competition demo controls."}
        </p>
      </section>

      <div className="max-w-[680px] bento-card rounded-3xl border p-6 flex flex-col divide-y divide-light-border dark:divide-dark-border">
        <div className="py-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-medium">{isId ? "Tema" : "Theme"}</div>
            <div className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId
                ? "Pilih tampilan terang (default) atau gelap."
                : "Switch between light (default) and dark surface."}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`h-8 px-3 rounded-lg border text-[12px] capitalize ${
                  state.theme === t
                    ? "border-baton-amber text-baton-amber-light dark:text-baton-amber font-medium"
                    : "border-light-border dark:border-dark-border"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="py-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-medium">Language</div>
            <div className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Toggle English or Bahasa Indonesia labels.
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(["EN", "ID"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={`h-8 px-3 rounded-lg border font-mono text-[12px] ${
                  state.lang === l
                    ? "border-baton-amber text-baton-amber-light dark:text-baton-amber font-medium"
                    : "border-light-border dark:border-dark-border"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-medium">Active demo persona</div>
            <div className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Currently signed in as {currentUser.name} ({currentUser.role}).
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                switchUser("u-raka");
                router.push("/student");
              }}
              className="h-8 px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px]"
            >
              Raka (Student)
            </button>
            <button
              type="button"
              onClick={() => {
                switchUser("u-nadia");
                router.push("/student/handovers");
              }}
              className="h-8 px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px]"
            >
              Nadia Putri (Student)
            </button>
            <button
              type="button"
              onClick={() => {
                switchUser("u-sari");
                router.push("/lecturer");
              }}
              className="h-8 px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px]"
            >
              Dr. Sari (Lecturer)
            </button>
          </div>
        </div>

        <div className="py-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-medium">
              {isId ? "Status Database (Supabase)" : "Database Status (Supabase)"}
            </div>
            <div className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {dbStatus === "connected"
                ? isId
                  ? "Terhubung ke Supabase Realtime (sinkronisasi multi-browser aktif)."
                  : "Connected to Supabase Realtime (live multi-browser sync active)."
                : dbStatus === "connecting"
                ? isId
                  ? "Menghubungkan ke Supabase..."
                  : "Connecting to Supabase..."
                : isId
                ? "Mode lokal (jalankan supabase/schema.sql di SQL Editor Supabase untuk mengaktifkan tabel)."
                : "Local fallback (run supabase/schema.sql in Supabase SQL Editor to enable tables)."}
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full border text-[12px] font-medium shrink-0 ${
              dbStatus === "connected"
                ? "bg-status-done/12 text-status-done border-status-done/30"
                : "bg-baton-amber/12 text-baton-amber-light dark:text-baton-amber border-baton-amber/30"
            }`}
          >
            {dbStatus === "connected"
              ? "Realtime"
              : dbStatus === "connecting"
              ? "Connecting"
              : "Local fallback"}
          </span>
        </div>

        <div className="py-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-medium">Reset demo data</div>
            <div className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Clear localStorage and restore the initial Team Orion & IF2240 state.
            </div>
          </div>
          <button
            type="button"
            onClick={resetDemoData}
            className="h-8 px-3 rounded-lg border border-status-overdue text-status-overdue text-[12px] font-medium hover:bg-status-overdue/10"
          >
            Reset data
          </button>
        </div>
      </div>
    </AppShell>
  );
}

