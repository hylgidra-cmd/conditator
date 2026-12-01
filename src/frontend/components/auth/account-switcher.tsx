"use client";

import type { Role } from "@prisma/client";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { BrowserAccount } from "@/backend/auth/session";
import { postJson } from "@/backend/client/api";
import { cn, FOCUS_RING } from "@/frontend/components/ds/cn";
import { Link, useRouter } from "@/i18n/navigation";

const COPY = {
  kk: {
    roles: {
      STUDENT: "Student",
      COMPANY: "Jumıs beriwshi",
      ADMIN: "Admin",
    },
    accountsTitle: "Bul brauzerdegi akkauntlar",
    active: "Belsendi",
    switching: "Ótilmekte...",
    openAccount: "Kabinetke ótiw",
    addAccount: "Basqa akkauntqa kiriw",
    registerAccount: "Jańa akkaunt ashıw",
    logoutCurrent: "Bul akkaunttan shıǵıw",
    logoutAll: "Barlıq akkauntlardan shıǵıw",
  },
  uz: {
    roles: {
      STUDENT: "Talaba",
      COMPANY: "Ish beruvchi",
      ADMIN: "Admin",
    },
    accountsTitle: "Ushbu brauzerdagi akkauntlar",
    active: "Faol",
    switching: "O'tilmoqda...",
    openAccount: "Kabinetga o'tish",
    addAccount: "Boshqa akkauntga kirish",
    registerAccount: "Yangi akkaunt ochish",
    logoutCurrent: "Ushbu akkauntdan chiqish",
    logoutAll: "Barcha akkauntlardan chiqish",
  },
  ru: {
    roles: {
      STUDENT: "Студент",
      COMPANY: "Работодатель",
      ADMIN: "Админ",
    },
    accountsTitle: "Аккаунты в этом браузере",
    active: "Активен",
    switching: "Переключение...",
    openAccount: "Открыть кабинет",
    addAccount: "Войти в другой аккаунт",
    registerAccount: "Создать новый аккаунт",
    logoutCurrent: "Выйти из этого аккаунта",
    logoutAll: "Выйти из всех аккаунтов",
  },
  en: {
    roles: {
      STUDENT: "Student",
      COMPANY: "Employer",
      ADMIN: "Admin",
    },
    accountsTitle: "Accounts in this browser",
    active: "Active",
    switching: "Switching...",
    openAccount: "Open account",
    addAccount: "Sign in to another account",
    registerAccount: "Create new account",
    logoutCurrent: "Sign out of this account",
    logoutAll: "Sign out of all accounts",
  },
} as const;

function targetForRole(role: Role): string {
  if (role === "ADMIN") return "/admin";
  if (role === "COMPANY") return "/company";
  return "/account";
}

function initialsOf(name: string, email: string): string {
  const src = name.trim() || email.trim();
  const parts = src.split(/[\s.@_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase() || "U";
}

function RoleIcon({ role }: { role: Role }) {
  if (role === "STUDENT") {
    return (
      <svg
        aria-hidden
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[#f05a12] dark:text-[#ff8c42]"
      >
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
      </svg>
    );
  }
  if (role === "COMPANY") {
    return (
      <svg
        aria-hidden
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[#f05a12] dark:text-[#ff8c42]"
      >
        <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-[#f05a12] dark:text-[#ff8c42]"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

export function AccountSwitcher({
  currentRole,
  currentEmail,
  accounts,
  variant = "dropdown",
}: {
  currentRole: Role;
  currentEmail: string;
  accounts: BrowserAccount[];
  variant?: "dropdown" | "inline";
}) {
  const locale = useLocale();
  const langKey =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const copy = COPY[langKey];
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const list: BrowserAccount[] =
    accounts.length > 0
      ? accounts
      : [
          {
            userId: "current",
            email: currentEmail,
            role: currentRole,
            displayName: currentEmail,
            isActive: true,
          },
        ];

  async function handleSwitch(acc: BrowserAccount) {
    if (acc.isActive || busyId) {
      setOpen(false);
      return;
    }
    setBusyId(acc.userId);
    const res = await postJson<{ ok: boolean; role: Role }>(
      "/api/auth/switch",
      { userId: acc.userId },
    );
    setBusyId(null);
    if (res.ok) {
      setOpen(false);
      router.replace(targetForRole(res.data.role));
      router.refresh();
    }
  }

  async function handleLogout(all = false) {
    if (busyId) return;
    setBusyId(all ? "__all__" : "__one__");
    const res = await postJson<{
      ok: boolean;
      remaining?: number;
      switchedToRole?: Role;
    }>("/api/auth/logout", all ? { all: true } : {});
    setBusyId(null);
    setOpen(false);
    if (res.ok && res.data.switchedToRole) {
      router.replace(targetForRole(res.data.switchedToRole));
    } else {
      router.replace("/");
    }
    router.refresh();
  }

  if (variant === "inline") {
    return (
      <div className="w-full space-y-2.5">
        <p className="text-subtle text-[11px] font-extrabold tracking-wide uppercase">
          {copy.accountsTitle}
        </p>
        <div className="space-y-1.5">
          {list.map((acc) => (
            <button
              key={acc.userId}
              type="button"
              disabled={Boolean(busyId)}
              onClick={() => handleSwitch(acc)}
              className={cn(
                "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                acc.isActive
                  ? "border-[#f05a12]/45 bg-[#fff4ec] dark:border-orange-500/45 dark:bg-[#2a1910]"
                  : "border-line bg-canvas hover:border-primary/50",
              )}
            >
              <div className="min-w-0">
                <p className="text-text truncate font-bold">
                  {acc.displayName}
                </p>
                <p className="text-subtle truncate text-[11px]">
                  {copy.roles[acc.role]} · {acc.email}
                </p>
              </div>
              {acc.isActive ? (
                <span className="shrink-0 rounded-full bg-[#f05a12]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#d94608] dark:text-[#ff9c59]">
                  {copy.active}
                </span>
              ) : busyId === acc.userId ? (
                <span className="text-subtle shrink-0 text-[10px]">
                  {copy.switching}
                </span>
              ) : null}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href="/login?switch=1"
            className="border-line bg-canvas text-text hover:border-primary rounded-xl border px-3 py-1.5 text-xs font-bold"
          >
            + {copy.addAccount}
          </Link>
          <button
            type="button"
            disabled={Boolean(busyId)}
            onClick={() => handleLogout(false)}
            className="border-line bg-canvas text-danger rounded-xl border px-3 py-1.5 text-xs font-bold"
          >
            {copy.logoutCurrent}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative hidden lg:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[#f5ccb0] bg-[#fff4ec] px-3.5 text-xs font-bold text-[#9a3412] shadow-[0_2px_8px_rgba(240,90,18,0.08)] transition-all hover:border-[#f05a12]/60 hover:bg-[#ffe8d6] dark:border-orange-500/35 dark:bg-[#23150e] dark:text-[#ffb07a] dark:shadow-[0_4px_14px_rgba(0,0,0,0.4)] dark:hover:border-orange-400/65 dark:hover:bg-[#311c11]",
          FOCUS_RING,
        )}
      >
        <RoleIcon role={currentRole} />
        <span>{copy.roles[currentRole]}</span>
        {list.length > 1 ? (
          <span className="inline-flex size-4.5 items-center justify-center rounded-full bg-[#f05a12] text-[10px] font-black text-white">
            {list.length}
          </span>
        ) : null}
        <svg
          aria-hidden
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn("transition-transform", open ? "rotate-180" : "")}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          className="border-line bg-card shadow-float absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border p-2.5 backdrop-blur-xl dark:border-orange-500/25 dark:bg-[#14100e]"
        >
          <p className="text-subtle px-2.5 pt-1 pb-2 text-[11px] font-extrabold tracking-wide uppercase">
            {copy.accountsTitle}
          </p>

          <div className="max-h-60 space-y-1 overflow-y-auto">
            {list.map((acc) => (
              <button
                key={acc.userId}
                type="button"
                role="menuitem"
                disabled={Boolean(busyId)}
                onClick={() => handleSwitch(acc)}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                  acc.isActive
                    ? "bg-[#fff4ec] dark:bg-[#2a1910]"
                    : "hover:bg-canvas dark:hover:bg-white/[0.06]",
                )}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f05a12]/15 text-[11px] font-black text-[#d94608] dark:bg-orange-500/20 dark:text-[#ff9c59]">
                  {initialsOf(acc.displayName, acc.email)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-text truncate text-xs font-extrabold">
                      {acc.displayName}
                    </span>
                    <span className="border-line bg-canvas text-subtle shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold">
                      {copy.roles[acc.role]}
                    </span>
                  </div>
                  <p className="text-subtle truncate text-[11px]">
                    {acc.email}
                  </p>
                </div>
                {acc.isActive ? (
                  <span className="shrink-0 text-xs font-black text-[#f05a12] dark:text-[#ff8c42]">
                    ✓
                  </span>
                ) : busyId === acc.userId ? (
                  <span className="text-subtle shrink-0 text-[10px]">…</span>
                ) : null}
              </button>
            ))}
          </div>

          <div className="border-line/70 mt-2 space-y-1 border-t pt-2">
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="text-text hover:bg-canvas flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold transition-colors dark:hover:bg-white/[0.06]"
            >
              <span>👤</span>
              <span>{copy.openAccount}</span>
            </Link>
            <Link
              href="/login?switch=1"
              onClick={() => setOpen(false)}
              className="text-primary-text hover:bg-primary-soft/60 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-extrabold transition-colors"
            >
              <span>＋</span>
              <span>{copy.addAccount}</span>
            </Link>
            <Link
              href="/register?switch=1"
              onClick={() => setOpen(false)}
              className="text-subtle hover:bg-canvas hover:text-text flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors dark:hover:bg-white/[0.06]"
            >
              <span>✨</span>
              <span>{copy.registerAccount}</span>
            </Link>
          </div>

          <div className="border-line/70 mt-2 space-y-1 border-t pt-2">
            <button
              type="button"
              disabled={Boolean(busyId)}
              onClick={() => handleLogout(false)}
              className="text-danger hover:bg-danger-soft/60 flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-colors"
            >
              <span>↪</span>
              <span>{copy.logoutCurrent}</span>
            </button>
            {list.length > 1 ? (
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => handleLogout(true)}
                className="text-subtle hover:text-danger flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors"
              >
                <span>{copy.logoutAll}</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
