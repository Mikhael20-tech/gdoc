"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { User } from "@/lib/types";

const CORE_DEMO_IDS = new Set(["u-raka", "u-nadia", "u-bima", "u-laras", "u-sari"]);

function ProfileEditor({
  user,
  isId,
  updateProfile,
}: {
  user: User;
  isId: boolean;
  updateProfile: (updates: {
    name: string;
    email: string;
    institution: string;
    studentId?: string;
    password?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [institution, setInstitution] = useState(user.institution);
  const [studentId, setStudentId] = useState(user.studentId ?? "");
  const [password, setPassword] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErr("");
    setSavingProfile(true);
    const res = await updateProfile({
      name,
      email,
      institution,
      studentId,
      password,
    });
    setSavingProfile(false);
    if (!res.ok) {
      setProfileErr(res.error ?? (isId ? "Gagal menyimpan profil." : "Failed to save profile."));
    } else {
      setPassword("");
    }
  };

  return (
    <form onSubmit={handleSaveProfile} className="pb-6 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-baton-amber/15 border border-baton-amber/40 flex items-center justify-center font-mono text-[13px] font-semibold text-baton-amber-light dark:text-baton-amber">
            {user.initials}
          </span>
          <div>
            <div className="text-[14px] font-semibold">
              {isId ? "Profil & Akun" : "Account & Profile"}
            </div>
            <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId
                ? "Perubahan disimpan ke Supabase dan otomatis sinkron ke perangkat lain yang login dengan akun ini."
                : "Changes save to Supabase and sync automatically across devices signed in with this account."}
            </div>
          </div>
        </div>
        <span className="px-2.5 py-0.5 rounded-full border border-light-border dark:border-dark-border text-[11px] font-mono capitalize shrink-0">
          {user.role}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-[12px] font-medium">
            {isId ? "Nama lengkap" : "Full name"}
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[12px] font-medium">
            {isId ? "Email universitas" : "University email"}
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[12px] font-medium">
            {isId ? "Institusi / Kampus" : "Institution"}
          </label>
          <input
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px] focus:outline-none"
          />
        </div>

        {user.role === "student" && (
          <div className="flex flex-col gap-1">
            <label className="text-[12px] font-medium">
              {isId ? "NIM" : "Student ID"}
            </label>
            <input
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="1202220145"
              className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px] focus:outline-none"
            />
          </div>
        )}

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-[12px] font-medium">
            {isId ? "Kata sandi baru (opsional)" : "New password (optional)"}
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              isId
                ? "Kosongkan jika tidak ingin mengubah"
                : "Leave blank to keep current password"
            }
            className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[13px] focus:outline-none"
          />
        </div>
      </div>

      {profileErr && (
        <span className="text-[12px] text-status-overdue">{profileErr}</span>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-3 text-[12px]">
          <Link
            href="/auth/sign-up"
            className="font-medium text-baton-amber-light dark:text-baton-amber hover:underline"
          >
            {isId ? "+ Buat akun baru" : "+ Create new account"}
          </Link>
          <Link
            href="/auth/sign-in"
            className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline"
          >
            {isId ? "Masuk dengan email lain" : "Sign in with another email"}
          </Link>
        </div>
        <button
          type="submit"
          disabled={savingProfile}
          className="h-8 px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-medium hover:opacity-90 disabled:opacity-60"
        >
          {savingProfile
            ? isId
              ? "Menyimpan..."
              : "Saving..."
            : isId
            ? "Simpan profil"
            : "Save profile"}
        </button>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const {
    state,
    currentUser,
    dbStatus,
    setTheme,
    setLang,
    switchUser,
    updateProfile,
    deleteAccount,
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
        <ProfileEditor
          key={`${currentUser.id}-${currentUser.name}-${currentUser.email}-${currentUser.institution}`}
          user={currentUser}
          isId={isId}
          updateProfile={updateProfile}
        />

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

        <div className="py-5 flex flex-col gap-3">
          <div>
            <div className="text-[14px] font-medium">
              {isId ? "Daftar akun tersinkronisasi" : "Synced accounts"}
            </div>
            <div className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId
                ? `Sedang masuk sebagai ${currentUser.name} (${currentUser.role}). Pilih akun untuk beralih cepat.`
                : `Currently signed in as ${currentUser.name} (${currentUser.role}). Click any account to switch.`}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {state.users.map((u) => {
              const isActive = u.id === currentUser.id;
              const isCustom = !CORE_DEMO_IDS.has(u.id);
              return (
                <div key={u.id} className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      switchUser(u.id);
                      router.push(u.role === "lecturer" ? "/lecturer" : "/student");
                    }}
                    className={`h-8 px-3 rounded-lg border text-[12px] ${
                      isActive
                        ? "border-baton-amber text-baton-amber-light dark:text-baton-amber font-medium"
                        : "border-light-border dark:border-dark-border"
                    }`}
                  >
                    {u.name} ({u.role === "lecturer" ? (isId ? "Dosen" : "Lecturer") : isId ? "Mhs" : "Student"})
                  </button>
                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => deleteAccount(u.id)}
                      title={isId ? "Hapus akun" : "Delete account"}
                      className="h-8 px-2 rounded-lg border border-status-overdue/40 text-status-overdue text-[11px] hover:bg-status-overdue/10"
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}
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

