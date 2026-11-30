"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/lib/store";
import { localizeNotification, localizeRelativeTime } from "@/lib/utils";

interface NavItem {
  href: string;
  labelEn: string;
  labelId: string;
  badge?: number;
  icon: React.ReactNode;
}

export function AppShell({
  breadcrumb,
  children,
}: {
  breadcrumb: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    currentUser,
    toggleTheme,
    toggleLang,
    switchUser,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [sidebarProfileOpen, setSidebarProfileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(248);
  const [isResizing, setIsResizing] = useState(false);

  const userNotifications = state.notifications.filter(
    (n) => !n.userId || n.userId === currentUser.id
  );
  const unreadNotifs = userNotifications.filter((n) => !n.read).length;
  const pendingHandoversCount = state.handovers.filter(
    (h) => h.status === "pending" && currentUser.role === "student" && h.toId === currentUser.id
  ).length;
  const openReportsCount = state.reports.filter((r) => r.status === "open").length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
        setSidebarProfileOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!isResizing) return;
    const onMouseMove = (e: MouseEvent) => {
      const nextWidth = Math.min(340, Math.max(200, e.clientX));
      setSidebarWidth(nextWidth);
    };
    const onMouseUp = () => {
      setIsResizing(false);
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [isResizing]);

  const isLecturer = currentUser.role === "lecturer";

  const studentNav: NavItem[] = [
    {
      href: "/student",
      labelEn: "Dashboard",
      labelId: "Beranda",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="2" width="5" height="5" rx="1" />
          <rect x="9" y="2" width="5" height="5" rx="1" />
          <rect x="2" y="9" width="5" height="5" rx="1" />
          <rect x="9" y="9" width="5" height="5" rx="1" />
        </svg>
      ),
    },
    {
      href: "/student/courses",
      labelEn: "My courses",
      labelId: "Mata kuliah",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 3.5h4.5a1.5 1.5 0 011.5 1.5v8.5H4a1.5 1.5 0 01-1.5-1.5V3.5zM13.5 3.5H9A1.5 1.5 0 007.5 5v8.5H12a1.5 1.5 0 001.5-1.5V3.5z" />
        </svg>
      ),
    },
    {
      href: "/student/workspace",
      labelEn: "Group workspace",
      labelId: "Ruang kelompok",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="4" cy="8" r="2" />
          <circle cx="12" cy="8" r="2" />
          <path d="M6 8h4" />
        </svg>
      ),
    },
    {
      href: "/student/handovers",
      labelEn: "Handovers",
      labelId: "Serah terima",
      badge: pendingHandoversCount,
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 8h11M10 4.5L13.5 8 10 11.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  ];

  const lecturerNav: NavItem[] = [
    {
      href: "/lecturer",
      labelEn: "Dashboard",
      labelId: "Beranda",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="2" width="5" height="5" rx="1" />
          <rect x="9" y="2" width="5" height="5" rx="1" />
          <rect x="2" y="9" width="5" height="5" rx="1" />
          <rect x="9" y="9" width="5" height="5" rx="1" />
        </svg>
      ),
    },
    {
      href: "/lecturer/courses",
      labelEn: "Courses",
      labelId: "Mata kuliah",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2.5 3.5h4.5a1.5 1.5 0 011.5 1.5v8.5H4a1.5 1.5 0 01-1.5-1.5V3.5zM13.5 3.5H9A1.5 1.5 0 007.5 5v8.5H12a1.5 1.5 0 001.5-1.5V3.5z" />
        </svg>
      ),
    },
    {
      href: "/lecturer/assignments",
      labelEn: "Assignments",
      labelId: "Tugas kelompok",
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 4h10M3 8h10M3 12h6" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      href: "/lecturer/reports",
      labelEn: "Reports",
      labelId: "Laporan",
      badge: openReportsCount,
      icon: (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 3.5h10v7H6l-3 2.5V3.5z" strokeLinejoin="round" />
        </svg>
      ),
    },
  ];

  const navItems = isLecturer ? lecturerNav : studentNav;

  const studentQuickLinks = [
    { label: state.lang === "ID" ? "Beranda Mahasiswa" : "Student Dashboard", href: "/student" },
    { label: state.lang === "ID" ? "Mata Kuliah Saya" : "My Courses", href: "/student/courses" },
    { label: state.lang === "ID" ? "Ruang Kelompok — Team Orion" : "Group Workspace — Team Orion", href: "/student/workspace" },
    { label: state.lang === "ID" ? "Serah Terima Masuk" : "Incoming Handovers", href: "/student/handovers" },
    { label: state.lang === "ID" ? "Skripsi (Fase 2)" : "Thesis (Phase 2)", href: "/thesis" },
    { label: state.lang === "ID" ? "Pengaturan & Preferensi" : "Settings & Preferences", href: "/settings" },
  ];

  const lecturerQuickLinks = [
    { label: state.lang === "ID" ? "Beranda Dosen" : "Lecturer Dashboard", href: "/lecturer" },
    { label: state.lang === "ID" ? "Daftar Tugas & Kelompok" : "Assignments & 11 Groups", href: "/lecturer/assignments" },
    { label: state.lang === "ID" ? "Buat Tugas Kelompok Baru" : "New Group Assignment Wizard", href: "/lecturer/assignments/new" },
    { label: state.lang === "ID" ? "Detail Kelompok — Team Orion" : "Group Detail — Team Orion", href: "/lecturer/groups/g-orion" },
    { label: state.lang === "ID" ? "Mata Kuliah — IF2240" : "Course Page — IF2240", href: "/lecturer/courses" },
    { label: state.lang === "ID" ? "Kotak Laporan" : "Reports Inbox", href: "/lecturer/reports" },
    { label: state.lang === "ID" ? "Pengaturan & Preferensi" : "Settings & Preferences", href: "/settings" },
  ];

  const quickLinks = (isLecturer ? lecturerQuickLinks : studentQuickLinks).filter((item) =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Subtle Apple-style Ambient Canvas Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="animate-orb-float absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full bg-baton-amber/12 dark:bg-baton-amber/10 blur-[110px]" />
        <div
          className="animate-orb-float absolute top-1/3 -right-32 w-[380px] h-[380px] rounded-full bg-status-returned/10 dark:bg-status-returned/12 blur-[120px]"
          style={{ animationDelay: "-6s" }}
        />
      </div>

      {/* Top Bar (52px) */}
      <header className="sticky top-0 z-30 h-[52px] bg-white/95 dark:bg-[#141518]/92 backdrop-blur-xl border-b border-light-border dark:border-dark-border px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-xl border border-light-border dark:border-dark-border text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" strokeLinecap="round" />
            </svg>
          </button>

          <button
            type="button"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setSidebarCollapsed((v) => !v)}
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-xl border border-light-border dark:border-dark-border text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="2" y="2.5" width="12" height="11" rx="2" />
              <path d="M6 2.5v11" />
            </svg>
          </button>

          <Link
            href="/"
            className="flex items-center gap-2 text-light-on-surface dark:text-dark-on-surface shrink-0 focus-visible:outline-none"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 11L11 3M5.5 3.5L12.5 10.5" strokeLinecap="round" />
              <circle cx="12" cy="4" r="1.5" fill="currentColor" stroke="none" />
            </svg>
            <span className="text-[15px] font-semibold tracking-tight">
              AcademiaFlow
            </span>
          </Link>

          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:inline">
            /
          </span>
          <span className="hidden sm:inline text-[13px] text-light-on-surface dark:text-dark-on-surface font-medium truncate">
            {breadcrumb}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border border-light-border dark:border-dark-border text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{state.lang === "ID" ? "Data demo" : "Demo data"}</span>
            <span className="text-light-border dark:text-dark-border">·</span>
            <button
              type="button"
              onClick={resetDemoData}
              className="hover:text-light-on-surface dark:hover:text-dark-on-surface font-medium"
            >
              {state.lang === "ID" ? "Atur ulang demo" : "Reset demo"}
            </button>
          </div>

          <button
            type="button"
            aria-label="Search"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-2 min-h-[32px] px-2 sm:px-2.5 rounded-lg border border-light-border dark:border-dark-border bg-light-surface-elevated dark:bg-dark-surface-elevated text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="7" cy="7" r="4.5" />
              <path d="M10.5 10.5L14 14" strokeLinecap="round" />
            </svg>
            <span className="hidden sm:inline font-mono text-[12px]">⌘K</span>
          </button>

          <button
            type="button"
            onClick={toggleLang}
            className="min-h-[32px] px-2 font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <span className={state.lang === "EN" ? "text-light-on-surface dark:text-dark-on-surface font-medium" : ""}>
              EN
            </span>
            <span>/</span>
            <span className={state.lang === "ID" ? "text-light-on-surface dark:text-dark-on-surface font-medium" : ""}>
              ID
            </span>
          </button>

          <button
            type="button"
            aria-label="Toggle theme"
            onClick={toggleTheme}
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

          <button
            type="button"
            aria-label="Notifications"
            onClick={() => setNotifOpen(true)}
            className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 6.5a4 4 0 018 0c0 3 1.5 4.5 1.5 4.5H2.5S4 9.5 4 6.5z" />
              <path d="M6.5 13a1.5 1.5 0 003 0" strokeLinecap="round" />
            </svg>
            <span className="font-mono text-[12px] tabular-nums">{unreadNotifs}</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-label={currentUser.name}
              className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border text-[12px] font-medium text-light-on-surface dark:text-dark-on-surface"
            >
              {currentUser.initials}
            </button>

            {userMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  aria-hidden="true"
                  onClick={() => setUserMenuOpen(false)}
                />
                <div className="animate-modal-pop absolute right-0 mt-2 w-64 rounded-2xl border glass-elevated p-2 z-50">
                <div className="px-2.5 py-2 border-b border-light-border dark:border-dark-border">
                  <div className="text-[13px] font-medium text-light-on-surface dark:text-dark-on-surface">
                    {currentUser.name}
                  </div>
                  <div className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {currentUser.role === "lecturer" ? "Lecturer" : "Student"}
                  </div>
                </div>
                <div className="py-1.5">
                  <div className="px-2.5 py-1 text-[11px] uppercase tracking-wider text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                    Switch demo persona
                  </div>
                  {[
                    { id: "u-raka", label: "Raka Pratama (Student)", to: "/student" },
                    { id: "u-nadia", label: "Nadia Putri (Student)", to: "/student/handovers" },
                    { id: "u-sari", label: "Dr. Sari Wulandari (Lecturer)", to: "/lecturer" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        switchUser(p.id);
                        setUserMenuOpen(false);
                        router.push(p.to);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[13px] flex items-center justify-between hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated ${
                        currentUser.id === p.id
                          ? "text-baton-amber-light dark:text-baton-amber font-medium"
                          : "text-light-on-surface dark:text-dark-on-surface"
                      }`}
                    >
                      <span>{p.label}</span>
                      {currentUser.id === p.id && (
                        <span className="w-1.5 h-1.5 rounded-full bg-baton-amber" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="pt-1 border-t border-light-border dark:border-dark-border">
                  <Link
                    href="/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-2.5 py-1.5 rounded-lg text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                  >
                    Settings
                  </Link>
                </div>
              </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1">
        {mobileMenuOpen && (
          <div
            data-scroll-lock="true"
            className="animate-backdrop-fade fixed inset-0 top-[52px] z-30 bg-black/40 backdrop-blur-xs lg:hidden overscroll-contain"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
        {/* Sidebar (Resizable, Collapsible & Sticky) */}
        <aside
          aria-label="Primary navigation"
          style={{
            width: mobileMenuOpen ? 248 : sidebarCollapsed ? 72 : sidebarWidth,
          }}
          className={`${
            mobileMenuOpen
              ? "animate-drawer-left fixed top-[52px] bottom-0 left-0 z-40 flex overflow-y-auto glass-elevated"
              : "hidden lg:flex lg:sticky lg:top-[52px] lg:h-[calc(100vh-52px)] lg:overflow-y-auto relative glass"
          } ${
            isResizing ? "" : "transition-[width] duration-200 ease-out"
          } flex-col justify-between shrink-0 border-r py-4 px-2.5`}
        >
          {/* Resize Handle (Desktop expanded) */}
          {!sidebarCollapsed && !mobileMenuOpen && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize sidebar"
              onMouseDown={() => setIsResizing(true)}
              className="hidden lg:block absolute top-0 right-0 bottom-0 w-1.5 cursor-col-resize hover:bg-baton-amber/35 active:bg-baton-amber/50 transition-colors z-20"
            />
          )}

          <div className="flex flex-col gap-4">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active =
                  item.href === "/student" || item.href === "/lecturer"
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                const label = state.lang === "ID" ? item.labelId : item.labelEn;
                const isCompact = sidebarCollapsed && !mobileMenuOpen;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={isCompact ? label : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center ${
                      isCompact ? "justify-center px-0" : "justify-between px-3"
                    } gap-2 min-h-[38px] rounded-xl text-[13px] transition-colors ${
                      active
                        ? "font-semibold text-light-on-surface dark:text-dark-on-surface bg-light-surface-elevated dark:bg-dark-surface-elevated shadow-xs"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-elevated/70 dark:hover:bg-dark-surface-elevated/70"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className={active ? "text-baton-amber-light dark:text-baton-amber shrink-0" : "shrink-0"}>
                        {item.icon}
                      </span>
                      {!isCompact && <span className="truncate">{label}</span>}
                    </span>
                    {!isCompact && typeof item.badge === "number" && (
                      <span className="px-1.5 py-0.5 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-light-border dark:border-dark-border pt-2">
              <Link
                href="/thesis"
                title={
                  sidebarCollapsed && !mobileMenuOpen
                    ? isLecturer
                      ? "Thesis supervision"
                      : "Thesis"
                    : undefined
                }
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center ${
                  sidebarCollapsed && !mobileMenuOpen ? "justify-center px-0" : "justify-between px-3"
                } gap-2 min-h-[38px] rounded-xl text-[13px] ${
                  pathname === "/thesis"
                    ? "font-semibold text-light-on-surface dark:text-dark-on-surface bg-light-surface-elevated dark:bg-dark-surface-elevated"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-elevated/70 dark:hover:bg-dark-surface-elevated/70"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0">
                    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
                    <path d="M5.5 7V5a2.5 2.5 0 015 0v2" />
                  </svg>
                  {(!sidebarCollapsed || mobileMenuOpen) && (
                    <span className="truncate">
                      {isLecturer
                        ? state.lang === "ID"
                          ? "Bimbingan skripsi"
                          : "Thesis supervision"
                        : state.lang === "ID"
                        ? "Skripsi"
                        : "Thesis"}
                    </span>
                  )}
                </span>
                {(!sidebarCollapsed || mobileMenuOpen) && (
                  <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-baton-amber/15 text-baton-amber-light dark:text-baton-amber font-medium">
                    {state.lang === "ID" ? "Fase 2" : "Phase 2"}
                  </span>
                )}
              </Link>
            </div>

            <div className="border-t border-light-border dark:border-dark-border pt-2">
              <Link
                href="/settings"
                title={sidebarCollapsed && !mobileMenuOpen ? "Settings" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center ${
                  sidebarCollapsed && !mobileMenuOpen ? "justify-center px-0" : "px-3"
                } gap-2.5 min-h-[38px] rounded-xl text-[13px] ${
                  pathname === "/settings"
                    ? "font-semibold text-light-on-surface dark:text-dark-on-surface bg-light-surface-elevated dark:bg-dark-surface-elevated"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-elevated/70 dark:hover:bg-dark-surface-elevated/70"
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0">
                  <circle cx="8" cy="8" r="2.2" />
                  <path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1" strokeLinecap="round" />
                </svg>
                {(!sidebarCollapsed || mobileMenuOpen) && (
                  <span>{state.lang === "ID" ? "Pengaturan" : "Settings"}</span>
                )}
              </Link>
            </div>
          </div>

          <div className="relative pt-3 pb-2 lg:pb-10 border-t border-light-border dark:border-dark-border">
            {sidebarProfileOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  aria-hidden="true"
                  onClick={() => setSidebarProfileOpen(false)}
                />
                <div className="animate-modal-pop absolute left-0 bottom-full mb-2 min-w-[224px] rounded-2xl border glass-elevated p-2 z-50">
                  <div className="px-2.5 py-1 text-[11px] uppercase tracking-wider text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                    {state.lang === "ID" ? "Ganti profil demo" : "Switch profile"}
                  </div>
                  {[
                    { id: "u-raka", label: "Raka Pratama", role: "Student", to: "/student" },
                    { id: "u-nadia", label: "Nadia Putri", role: "Student", to: "/student/handovers" },
                    { id: "u-sari", label: "Dr. Sari Wulandari", role: "Lecturer", to: "/lecturer" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        switchUser(p.id);
                        setSidebarProfileOpen(false);
                        setMobileMenuOpen(false);
                        router.push(p.to);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[12px] flex items-center justify-between hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated ${
                        currentUser.id === p.id
                          ? "text-baton-amber-light dark:text-baton-amber font-medium"
                          : "text-light-on-surface dark:text-dark-on-surface"
                      }`}
                    >
                      <span className="flex flex-col">
                        <span>{p.label}</span>
                        <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {p.role}
                        </span>
                      </span>
                      {currentUser.id === p.id && (
                        <span className="w-1.5 h-1.5 rounded-full bg-baton-amber shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              type="button"
              title={sidebarCollapsed && !mobileMenuOpen ? `${currentUser.name} · Switch profile` : undefined}
              onClick={() => setSidebarProfileOpen((v) => !v)}
              className={`w-full py-2 rounded-xl flex items-center ${
                sidebarCollapsed && !mobileMenuOpen ? "justify-center px-0" : "justify-between px-2.5"
              } gap-2 text-left hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated transition-colors`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border text-[11px] font-medium inline-flex items-center justify-center shrink-0">
                  {currentUser.initials}
                </span>
                {(!sidebarCollapsed || mobileMenuOpen) && (
                  <div className="flex flex-col min-w-0">
                    <span className="text-[12px] text-light-on-surface dark:text-dark-on-surface font-medium truncate">
                      {currentUser.name}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {currentUser.institution}
                    </span>
                  </div>
                )}
              </div>
              {(!sidebarCollapsed || mobileMenuOpen) && (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="shrink-0 text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary"
                >
                  <path d="M5 6l3-3 3 3M5 10l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 px-4 sm:px-8 py-6 max-w-[1160px] mx-auto w-full flex flex-col gap-6">
          {children}
        </main>
      </div>

      {/* Notifications Right Drawer */}
      {notifOpen && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-[60] flex justify-end bg-black/40 backdrop-blur-xs overscroll-contain"
          onClick={() => setNotifOpen(false)}
        >
          <div
            className="animate-drawer-right w-full max-w-[380px] h-full glass-elevated border-l flex flex-col overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-[52px] px-4 border-b border-light-border dark:border-dark-border flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">
                {state.lang === "ID" ? "Notifikasi" : "Notifications"}
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                >
                  {state.lang === "ID" ? "Tandai semua dibaca" : "Mark all read"}
                </button>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  aria-label="Close notifications"
                  className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-light-border dark:divide-dark-border">
              {userNotifications.length === 0 ? (
                <div className="p-8 text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {state.lang === "ID" ? "Belum ada notifikasi." : "No notifications yet."}
                </div>
              ) : (
                userNotifications.map((n) => {
                  const locN = localizeNotification(n, state.lang);
                  return (
                <div
                  key={n.id}
                  className="p-4 flex flex-col gap-1 hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[13px] font-medium">
                      {!n.read && (
                        <span className="w-1.5 h-1.5 rounded-full bg-baton-amber shrink-0" />
                      )}
                      <span>{locN.title}</span>
                    </span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {localizeRelativeTime(n.timestamp, state.lang)}
                    </span>
                  </div>
                  <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {locN.body}
                  </p>
                  {n.href && (
                    <Link
                      href={n.href}
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                      }}
                      className="text-[12px] text-baton-amber-light dark:text-baton-amber hover:underline mt-1"
                    >
                      {state.lang === "ID" ? "Buka →" : "Open →"}
                    </Link>
                  )}
                </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Command Search Modal (⌘K) */}
      {searchOpen && (
        <div
          data-scroll-lock="true"
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/45 backdrop-blur-sm overscroll-contain"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="animate-modal-pop w-full max-w-[480px] rounded-2xl border glass-elevated overflow-hidden overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-light-border dark:border-dark-border flex items-center gap-2">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" strokeLinecap="round" />
              </svg>
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to workspace, course, or persona..."
                className="w-full bg-transparent text-[14px] focus:outline-none"
              />
              <span className="font-mono text-[11px] text-light-on-surface-tertiary dark:text-dark-on-surface-tertiary">
                ESC
              </span>
            </div>
            <div className="max-h-72 overflow-y-auto py-1">
              {quickLinks.length === 0 ? (
                <div className="px-4 py-6 text-center text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  No matching pages or personas.
                </div>
              ) : (
                quickLinks.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery("");
                      router.push(item.href);
                    }}
                    className="w-full text-left px-4 py-2.5 text-[13px] hover:bg-light-surface-elevated dark:hover:bg-dark-surface-elevated flex items-center justify-between"
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.href}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

