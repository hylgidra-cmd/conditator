"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";

type NavKey =
  | "dashboard"
  | "users"
  | "companies"
  | "vacancies"
  | "readiness"
  | "skillTemplates"
  | "complaints"
  | "payments"
  | "support";

const SIDEBAR_ITEMS: Array<{ href: string; key: NavKey }> = [
  { href: "/admin", key: "dashboard" },
  { href: "/admin/users", key: "users" },
  { href: "/admin/companies", key: "companies" },
  { href: "/admin/vacancies", key: "vacancies" },
  { href: "/admin/readiness", key: "readiness" },
  { href: "/admin/skill-templates", key: "skillTemplates" },
  { href: "/admin/complaints", key: "complaints" },
  { href: "/admin/payments", key: "payments" },
  { href: "/admin/support", key: "support" },
];

function NavIcon({ itemKey }: { itemKey: NavKey }) {
  switch (itemKey) {
    case "dashboard":
      return (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case "users":
      return (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "companies":
      return (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
          <path d="M9 22v-4h6v4" />
          <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
        </svg>
      );
    case "vacancies":
      return (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      );
    case "readiness":
      return (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
        </svg>
      );
    case "skillTemplates":
      return (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case "complaints":
      return (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" x2="12" y1="8" y2="12" />
          <line x1="12" x2="12.01" y1="16" y2="16" />
        </svg>
      );
    case "payments":
      return (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="14" x="2" y="5" rx="2" />
          <line x1="2" x2="22" y1="10" y2="10" />
        </svg>
      );
    case "support":
      return (
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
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
  const pathname = usePathname();

  function isActive(href: string): boolean {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="font-ui min-h-[calc(100vh-74px)] bg-[#F7F8FC] text-[#18181B] dark:bg-[#121216] dark:text-[#F4F4F6]">
      <div className="mx-auto flex max-w-[1460px] flex-col lg:flex-row">
        {/* Full-Height Flush Left Admin Sidebar (exact match to mockup Light + Dark) */}
        <aside className="flex shrink-0 flex-col justify-between border-b border-[#ECEEF5] bg-white px-4 py-4 lg:min-h-[calc(100vh-74px)] lg:w-60 lg:border-r lg:border-b-0 lg:px-4 lg:py-6 dark:border-[#272730] dark:bg-[#1A1A20]">
          <div>
            <div className="mb-4 flex items-center justify-between px-2">
              <span className="text-xs font-extrabold tracking-wide text-[#18181B] uppercase dark:text-[#F4F4F6]">
                {t("panelTitle")}
              </span>
              <span
                title={adminEmail}
                className="inline-flex items-center gap-1 rounded-full border border-[#A5A6F6]/40 bg-[#EEF0FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#5A5CE6] dark:bg-[#A5A6F6]/15 dark:text-[#A5A6F6]"
              >
                <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                </svg>
                <span>{t("adminBadge")}</span>
              </span>
            </div>

            <nav
              aria-label={t("panelTitle")}
              className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
            >
              {SIDEBAR_ITEMS.slice(0, 7).map((item) => {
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
                    <NavIcon itemKey={item.key} />
                    <span>{t(`nav.${item.key}`)}</span>
                  </Link>
                );
              })}

              <div className="my-2.5 hidden border-t border-[#ECEEF5] lg:block dark:border-[#272730]" />

              {SIDEBAR_ITEMS.slice(7).map((item) => {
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
                    <NavIcon itemKey={item.key} />
                    <span>{t(`nav.${item.key}`)}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Admin Content Area */}
        <div className="min-w-0 flex-1 px-4 pt-5 pb-16 sm:px-6 lg:px-8 lg:pt-7">
          {children}
        </div>
      </div>
    </div>
  );
}
