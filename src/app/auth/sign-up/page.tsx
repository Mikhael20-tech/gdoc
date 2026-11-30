"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AcademiaFlowLogo } from "@/components/AcademiaFlowLogo";
import { useApp } from "@/lib/store";
import { UserRole } from "@/lib/types";

export default function SignUpPage() {
  const router = useRouter();
  const { state, hydrated, isAuthenticated, currentUser, registerUser } = useApp();
  const isId = state.lang === "ID";
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<UserRole>("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [institution, setInstitution] = useState("Telkom University Surabaya");
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (hydrated && isAuthenticated && !submitting) {
      router.replace(currentUser.role === "lecturer" ? "/lecturer" : "/student");
    }
  }, [hydrated, isAuthenticated, currentUser.role, submitting, router]);

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    let hasErr = false;
    if (!name.trim()) {
      setNameError(isId ? "Nama lengkap wajib diisi." : "Full name is required.");
      hasErr = true;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setEmailError(
        isId ? "Masukkan email universitas yang valid." : "Enter a valid university email."
      );
      hasErr = true;
    }
    if (hasErr) return;

    setSubmitting(true);
    const res = await registerUser({
      name,
      email,
      role,
      institution,
      studentId,
      password,
    });
    setSubmitting(false);

    if (!res.ok) {
      setEmailError(res.error ?? (isId ? "Gagal membuat akun." : "Unable to create account."));
      return;
    }

    router.push(role === "lecturer" ? "/lecturer" : "/student");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 relative bg-light-background dark:bg-dark-background overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <div className="animate-orb-float absolute top-1/4 right-1/3 w-[380px] h-[380px] rounded-full bg-baton-amber/14 blur-[120px]" />
      </div>
      <div className="animate-fade-up w-full max-w-[440px] flex flex-col gap-6">
        <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold">
          <AcademiaFlowLogo className="w-5 h-5 shrink-0 text-[#081833] dark:text-white" />
          <span>AcademiaFlow</span>
        </Link>

        <div className="rounded-2xl border glass-elevated p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h1 className="text-[20px] font-semibold tracking-tight">
              {step === 1
                ? isId
                  ? "Pilih peran kamu"
                  : "Choose your role"
                : isId
                ? "Data diri"
                : "Your details"}
            </h1>
            <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isId ? `Langkah ${step} dari 2` : `Step ${step} of 2`}
            </span>
          </div>

          {step === 1 ? (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setRole("student")}
                className={`p-4 rounded-lg border text-left flex flex-col gap-1 ${
                  role === "student"
                    ? "border-baton-amber bg-light-surface-elevated dark:bg-dark-surface-elevated"
                    : "border-light-border dark:border-dark-border"
                }`}
              >
                <span className="text-[14px] font-medium">
                  {isId ? "Mahasiswa" : "Student"}
                </span>
                <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId
                    ? "Gabung mata kuliah, pegang estafet sub-tugas, serahkan pekerjaan dengan bukti."
                    : "Join courses, hold sub-task batons, hand over work with evidence."}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole("lecturer")}
                className={`p-4 rounded-lg border text-left flex flex-col gap-1 ${
                  role === "lecturer"
                    ? "border-baton-amber bg-light-surface-elevated dark:bg-dark-surface-elevated"
                    : "border-light-border dark:border-dark-border"
                }`}
              >
                <span className="text-[14px] font-medium">
                  {isId ? "Dosen" : "Lecturer"}
                </span>
                <span className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isId
                    ? "Buat mata kuliah, publikasikan tugas estafet, pantau kesehatan kelompok."
                    : "Create courses, publish relay assignments, monitor group health."}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="mt-2 h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium hover:opacity-90"
              >
                {isId ? "Lanjut" : "Continue"}
              </button>
            </div>
          ) : (
            <form onSubmit={handleFinish} noValidate className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Nama lengkap" : "Full name"}
                </label>
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) setNameError("");
                  }}
                  placeholder={role === "lecturer" ? "Dr. Sari Wulandari" : "Raka Pratama"}
                  className={`h-9 px-3 rounded-lg border bg-light-background dark:bg-dark-background text-[14px] focus:outline-none ${
                    nameError
                      ? "border-status-overdue"
                      : "border-light-border dark:border-dark-border"
                  }`}
                />
                {nameError && (
                  <span className="text-[12px] text-status-overdue">{nameError}</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Email universitas" : "University email"}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError("");
                  }}
                  placeholder="name@telkomuniversity.ac.id"
                  className={`h-9 px-3 rounded-lg border bg-light-background dark:bg-dark-background text-[14px] focus:outline-none ${
                    emailError
                      ? "border-status-overdue"
                      : "border-light-border dark:border-dark-border"
                  }`}
                />
                {emailError && (
                  <span className="text-[12px] text-status-overdue">{emailError}</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Universitas / Institusi" : "University / Institution"}
                </label>
                <input
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[14px] focus:outline-none"
                />
              </div>

              {role === "student" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-medium">
                    {isId ? "NIM (opsional)" : "Student ID (optional)"}
                  </label>
                  <input
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="1202220145"
                    className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[14px] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium">
                  {isId ? "Kata sandi" : "Password"}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-9 px-3 rounded-lg border border-light-border dark:border-dark-border bg-light-background dark:bg-dark-background text-[14px] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-9 px-4 rounded-lg border border-light-border dark:border-dark-border text-[13px]"
                >
                  {isId ? "Kembali" : "Back"}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium hover:opacity-90 disabled:opacity-60"
                >
                  {submitting
                    ? isId
                      ? "Menyimpan..."
                      : "Creating..."
                    : isId
                    ? "Buat akun"
                    : "Create account"}
                </button>
              </div>
            </form>
          )}
        </div>

        <p className="text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isId ? "Sudah punya akun?" : "Already have an account?"}{" "}
          <Link href="/auth/sign-in" className="text-light-on-surface dark:text-dark-on-surface underline">
            {isId ? "Masuk" : "Sign in"}
          </Link>
        </p>
      </div>
    </div>
  );
}

