"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AcademiaFlowLogo } from "@/components/AcademiaFlowLogo";
import { useApp } from "@/lib/store";

export default function SignInPage() {
  const router = useRouter();
  const { state, hydrated, isAuthenticated, currentUser, signInWithEmail } = useApp();
  const isId = state.lang === "ID";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (hydrated && isAuthenticated && !submitting) {
      router.replace(currentUser.role === "lecturer" ? "/lecturer" : "/student");
    }
  }, [hydrated, isAuthenticated, currentUser.role, submitting, router]);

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
          <AcademiaFlowLogo className="w-5 h-5 shrink-0 text-[#081833] dark:text-white" />
          <span>AcademiaFlow</span>
        </Link>

        <div className="rounded-2xl border glass-elevated p-6 flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-[20px] font-semibold tracking-tight">
              {isId ? "Masuk" : "Sign in"}
            </h1>
            <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId
                ? "Masuk menggunakan email kampus dan kata sandi akun Anda."
                : "Sign in with your university email and account password."}
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-[13px] font-medium">
                {isId ? "Email kampus" : "University email"}
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError("");
                }}
                placeholder="raka.pratama@telkomuniversity.ac.id"
                className={`h-9 px-3 rounded-lg border bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface text-[14px] focus:outline-none ${
                  error
                    ? "border-status-overdue"
                    : "border-light-border dark:border-dark-border focus:border-baton-amber"
                }`}
              />
              {error && (
                <span className="text-[12px] text-status-overdue">{error}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-[13px] font-medium">
                {isId ? "Kata sandi" : "Password"}
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface text-[14px] focus:outline-none focus:border-baton-amber"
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
        </div>

        <p className="text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isId ? "Belum punya akun?" : "New to AcademiaFlow?"}{" "}
          <Link href="/auth/sign-up" className="text-light-on-surface dark:text-dark-on-surface underline">
            {isId ? "Buat akun" : "Create an account"}
          </Link>
        </p>
      </div>
    </div>
  );
}

