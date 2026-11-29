"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/lib/store";

export default function ThesisComingSoonPage() {
  const { currentUser } = useApp();
  const backHref = currentUser.role === "lecturer" ? "/lecturer" : "/student";

  return (
    <AppShell breadcrumb="Thesis supervision · Phase 2">
      <div className="max-w-[560px] py-12 flex flex-col gap-4">
        <span className="font-mono text-[12px] text-baton-amber-light dark:text-baton-amber">
          PHASE 2 · COMING SOON
        </span>
        <h1 className="text-[24px] font-semibold tracking-tight">
          Thesis & final-year supervision
        </h1>
        <p className="text-[14px] leading-6 text-light-on-surface-variant dark:text-dark-on-surface-variant">
          The same relay baton model—chapter drafts, advisor review, and
          revision handovers with clear timestamps—is coming for skripsi and
          capstone supervision in Phase 2.
        </p>
        <div className="pt-2">
          <Link
            href={backHref}
            className="h-9 px-4 inline-flex items-center rounded-lg border border-light-border dark:border-dark-border text-[13px] font-medium hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
          >
            ← Back to dashboard
          </Link>
        </div>
      </div>
    </AppShell>
  );
}

