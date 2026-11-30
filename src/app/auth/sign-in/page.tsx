"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";

export default function SignInPage() {
  const router = useRouter();
  const { state, switchUser, signInWithEmail } = useApp();
  const isId = state.lang === "ID";
  const [email, setEmail] = useState("raka.pratama@telkomuniversity.ac.id");
  const [password, setPassword] = useState("••••••••");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@") || !email.includes(".")) {
      setError(
        isId
          ? "Masukkan alamat email universitas yang valid."
          : "Enter a valid university email address."
      );
      return;
    }
    setError("");
    setSubmitting(true);
    const res = await signInWithEmail(email, password);
    setSubmitting(false);
    if (!res.ok || !res.user) {
      setError(
        res.error ??
          (isId ? "Gagal masuk ke akun." : "Unable to sign in.")
      );
      return;
    }
    router.push(res.user.role === "lecturer" ? "/lecturer" : "/student");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 relative bg-light-background dark:bg-dark-background overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <div className="animate-orb-float absolute top-1/4 left-1/3 w-[380px] h-[380px] rounded-full bg-baton-amber/14 blur-[120px]" />
      </div>
      <div className="animate-fade-up w-full max-w-[400px] flex flex-col gap-6">
        <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 11L11 3M5.5 3.5L12.5 10.5" strokeLinecap="round" />
            <circle cx="12" cy="4" r="1.5" fill="currentColor" stroke="none" />
          </svg>
          <span>AcademiaFlow</span>
        </Link>

        <div className="rounded-2xl border glass-elevated p-6 flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-[20px] font-semibold tracking-tight">Sign in</h1>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Use your university email or pick a demo account below.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-[13px] font-medium">
                University email
              </label>
              <input
                id="email"
                type="text"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                className={`h-9 px-3 rounded-lg border bg-light-background dark:bg-dark-background text-[14px] focus:outline-none ${
                  error
                    ? "border-status-overdue"
                    : "border-light-border dark:border-dark-border focus:border-dark-on-surface-variant"
                }`}
              />
              {error && (
                <span className="text-[12px] text-status-overdue">{error}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-[13px] font-medium">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[14px] focus:outline-none focus:border-dark-on-surface-variant"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium hover:opacity-90 disabled:opacity-60"
            >
              {submitting
                ? isId
                  ? "Menghubungkan..."
                  : "Signing in..."
                : isId
                ? "Masuk"
                : "Sign in"}
            </button>
          </form>

          <div className="pt-4 border-t border-light-border dark:border-dark-border flex flex-col gap-2">
            <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Quick demo sign-in
            </span>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  switchUser("u-raka");
                  router.push("/student");
                }}
                className="h-8 px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px] text-left hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated flex items-center justify-between"
              >
                <span>Raka Pratama (Student)</span>
                <span className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  → /student
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  switchUser("u-sari");
                  router.push("/lecturer");
                }}
                className="h-8 px-3 rounded-lg border border-light-border dark:border-dark-border text-[12px] text-left hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated flex items-center justify-between"
              >
                <span>Dr. Sari Wulandari (Lecturer)</span>
                <span className="font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  → /lecturer
                </span>
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          New to AcademiaFlow?{" "}
          <Link href="/auth/sign-up" className="text-light-on-surface dark:text-dark-on-surface underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

