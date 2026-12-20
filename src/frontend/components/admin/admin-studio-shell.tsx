"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { ThemeToggle } from "@/frontend/components/theme-toggle";
import { Link, usePathname } from "@/i18n/navigation";

type NavKey =
  | "dashboard"
  | "vacancies"
  | "candidates"
  | "messages"
  | "companies"
  | "support"
  | "settings";

type ShellLocale = "uz" | "kk" | "ru" | "en";

const MENU_LABELS: Record<ShellLocale, Record<NavKey, string>> = {
  uz: {
    dashboard: "Dashboard",
    vacancies: "Vakansiyalar",
    candidates: "Nomzodlar",
    messages: "Xabarlar",
    companies: "Kompaniya",
    support: "Yordam markazi",
    settings: "Sozlamalar",
  },
  kk: {
    dashboard: "Dashboard",
    vacancies: "Vakansiyalar",
    candidates: "Nomzodlar",
    messages: "Xabarlar",
    companies: "Kompaniya",
    support: "Yordam markazi",
    settings: "Sozlamalar",
  },
  ru: {
    dashboard: "Dashboard",
    vacancies: "Вакансии",
    candidates: "Кандидаты",
    messages: "Сообщения",
    companies: "Компания",
    support: "Центр поддержки",
    settings: "Настройки",
  },
  en: {
    dashboard: "Dashboard",
    vacancies: "Vacancies",
    candidates: "Candidates",
    messages: "Messages",
    companies: "Company",
    support: "Support Center",
    settings: "Settings",
  },
};

const MAIN_ITEMS: Array<{ href: string; key: NavKey }> = [
  { href: "/admin", key: "dashboard" },
  { href: "/admin/vacancies", key: "vacancies" },
  { href: "/admin/users", key: "candidates" },
  { href: "/admin/support", key: "messages" },
  { href: "/admin/companies", key: "companies" },
];

const SECONDARY_ITEMS: Array<{ href: string; key: NavKey }> = [
  { href: "/admin/support", key: "support" },
  { href: "/account", key: "settings" },
];

function NavIcon({ itemKey, active }: { itemKey: NavKey; active: boolean }) {
  const cls = active
    ? "shrink-0 text-[#18181B] dark:text-white"
    : "shrink-0 text-[#71717A] dark:text-[#9898A6]";
  switch (itemKey) {
    case "dashboard":
      return (
        <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case "vacancies":
      return (
        <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      );
    case "candidates":
      return (
        <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "messages":
      return (
        <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "companies":
      return (
        <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
          <path d="M9 22v-4h6v4" />
          <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
        </svg>
      );
    case "support":
      return (
        <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case "settings":
      return (
        <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

export function AdminStudioShell({
  adminEmail,
  children,
}: {
  adminEmail: string;
  children: ReactNode;
}) {
  const t = useTranslations("AdminStudio");
  const rawLocale = useLocale();
  const locale: ShellLocale =
    rawLocale === "kk" || rawLocale === "ru" || rawLocale === "en"
      ? rawLocale
      : "uz";
  const labels = MENU_LABELS[locale];
  const pathname = usePathname();
  const [localeOpen, setLocaleOpen] = useState(false);
  const locales: ShellLocale[] = ["uz", "kk", "ru", "en"];

  function isActive(href: string): boolean {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="font-ui min-h-screen bg-[#F7F8FC] text-[#18181B] dark:bg-[#121216] dark:text-[#F4F4F6]">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col lg:flex-row">
        {/* Exact 7-item Flush Left Sidebar matching the mockup */}
        <aside className="flex shrink-0 flex-col justify-between border-b border-[#ECEEF5] bg-white px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:border-r lg:border-b-0 lg:px-4 lg:py-6 dark:border-[#272730] dark:bg-[#1A1A20]">
          <div className="space-y-6">
            <Link href="/admin" className="flex items-center gap-2.5 px-2">
              <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#F97316] text-sm font-black text-white shadow-xs">
                C
              </span>
              <span className="text-base font-extrabold tracking-tight text-[#18181B] dark:text-white">
                Candidator
              </span>
            </Link>

            <nav
              aria-label={t("panelTitle")}
              className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
            >
              {MAIN_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[#F2F3F9] font-bold text-[#18181B] dark:bg-[#24242D] dark:text-white"
                        : "font-semibold text-[#636675] hover:bg-[#F7F8FC] hover:text-[#18181B] dark:text-[#9898A6] dark:hover:bg-[#22222A] dark:hover:text-white"
                    }`}
                  >
                    <NavIcon itemKey={item.key} active={active} />
                    <span>{labels[item.key]}</span>
                  </Link>
                );
              })}

              <div className="my-2.5 hidden border-t border-[#ECEEF5] lg:block dark:border-[#272730]" />

              {SECONDARY_ITEMS.map((item) => {
                const active =
                  item.key === "settings" ? isActive(item.href) : false;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[#F2F3F9] font-bold text-[#18181B] dark:bg-[#24242D] dark:text-white"
                        : "font-semibold text-[#636675] hover:bg-[#F7F8FC] hover:text-[#18181B] dark:text-[#9898A6] dark:hover:bg-[#22222A] dark:hover:text-white"
                    }`}
                  >
                    <NavIcon itemKey={item.key} active={active} />
                    <span>{labels[item.key]}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-4 hidden rounded-2xl border border-[#ECEEF5] bg-[#F7F8FC] p-3.5 lg:block dark:border-[#272730] dark:bg-[#121216]">
            <p className="truncate text-xs font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
              {t("adminBadge")}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#71717A] dark:text-[#9898A6]">
              {adminEmail}
            </p>
          </div>
        </aside>

        {/* Main Admin Content Area */}
        <div className="min-w-0 flex-1 px-4 pt-5 pb-16 sm:px-6 lg:px-8 lg:pt-6">
          <div className="mb-5 flex items-center justify-end gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setLocaleOpen((v) => !v)}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-xl border border-[#ECEEF5] bg-white px-2.5 text-xs font-extrabold uppercase text-[#18181B] transition hover:border-[#A5A6F6] dark:border-[#272730] dark:bg-[#1A1A20] dark:text-[#F4F4F6]"
              >
                {locale}
              </button>
              {localeOpen ? (
                <div className="absolute right-0 z-50 mt-1.5 w-24 overflow-hidden rounded-xl border border-[#ECEEF5] bg-white p-1 shadow-lg dark:border-[#272730] dark:bg-[#1A1A20]">
                  {locales.map((loc) => (
                    <Link
                      key={loc}
                      href={pathname}
                      locale={loc}
                      onClick={() => setLocaleOpen(false)}
                      className={`block rounded-lg px-2.5 py-1.5 text-xs font-bold uppercase transition ${
                        loc === locale
                          ? "bg-[#A5A6F6] text-[#18181B]"
                          : "text-[#636675] hover:bg-[#F7F8FC] hover:text-[#18181B] dark:text-[#9898A6] dark:hover:bg-[#24242D] dark:hover:text-white"
                      }`}
                    >
                      {loc}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
            <ThemeToggle
              toDark="Dark"
              toLight="Light"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#ECEEF5] bg-white text-[#71717A] transition hover:border-[#A5A6F6] hover:text-[#18181B] dark:border-[#272730] dark:bg-[#1A1A20] dark:text-[#9898A6] dark:hover:text-white"
            />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
