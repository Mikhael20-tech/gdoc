"use client";

import React, { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { UserRole } from "@/lib/types";

export function RoleGuard({
  allow,
  children,
}: {
  allow: UserRole;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { hydrated, isAuthenticated, currentUser, state, showToast, consumeSuppressGuardToast } = useApp();
  const redirectedRef = useRef(false);

  const mismatch = hydrated && (!isAuthenticated || currentUser.role !== allow);

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      if (!redirectedRef.current) {
        redirectedRef.current = true;
        consumeSuppressGuardToast();
        router.replace("/auth/sign-in");
      }
      return;
    }
    if (currentUser.role !== allow) {
      if (!redirectedRef.current) {
        redirectedRef.current = true;
        if (!consumeSuppressGuardToast()) {
          showToast(
            allow === "lecturer"
              ? state.lang === "ID"
                ? "Halaman ini khusus dosen"
                : "This page is for lecturers only"
              : state.lang === "ID"
              ? "Halaman ini khusus mahasiswa"
              : "This page is for students only"
          );
        }
        router.replace(currentUser.role === "lecturer" ? "/lecturer" : "/student");
      }
    } else {
      redirectedRef.current = false;
    }
  }, [hydrated, isAuthenticated, currentUser.role, allow, router, showToast, state.lang, consumeSuppressGuardToast]);

  // While reading localStorage or redirecting: render clean neutral skeleton, NEVER forbidden content
  if (!hydrated || mismatch) {
    return (
      <div className="min-h-screen bg-light-background dark:bg-dark-background flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-light-border dark:border-dark-border border-t-baton-amber animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}

