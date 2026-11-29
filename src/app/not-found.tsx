import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <div className="max-w-[420px] text-center flex flex-col items-center gap-4">
        <span className="font-mono text-[13px] text-baton-amber-light dark:text-baton-amber">
          404
        </span>
        <h1 className="text-[24px] font-semibold tracking-tight">
          This baton got lost
        </h1>
        <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          The page or workspace you are looking for does not exist or has been
          handed over somewhere else.
        </p>
        <div className="flex items-center gap-3 pt-2">
          <Link
            href="/"
            className="h-9 px-4 inline-flex items-center rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-medium"
          >
            Back to home
          </Link>
          <Link
            href="/student"
            className="h-9 px-4 inline-flex items-center rounded-lg border border-light-border dark:border-dark-border text-[13px] font-medium"
          >
            Student dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

