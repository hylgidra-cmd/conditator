"use client";

import type { ReactNode } from "react";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { Link } from "@/i18n/navigation";

export type HrNavKey =
  | "dashboard"
  | "vacancies"
  | "candidates"
  | "messages"
  | "company"
  | "support";

const NAV_COPY: Record<
  SkillTestLocale,
  {
    dashboard: string;
    vacancies: string;
    candidates: string;
    messages: string;
    company: string;
    support: string;
    settings: string;
    employerBadge: string;
    newVacancy: string;
    pilotShort: string;
    pilotBanner: (date: string) => string;
    pilotSub: string;
  }
> = {
  uz: {
    dashboard: "Dashboard",
    vacancies: "Vakansiyalar",
    candidates: "Candidatorlar",
    messages: "Xabarlar",
    company: "Kompaniya",
    support: "Yordam markazi",
    settings: "Sozlamalar",
    employerBadge: "Ish beruvchi",
    newVacancy: "+ Vakansiya joylash",
    pilotShort: "Bepul pilot rejimi",
    pilotBanner: (d) => `Bepul pilot davri: ${d} gacha barcha imkoniyatlar bepul`,
    pilotSub: "Barcha imkoniyatlar bepul",
  },
  kk: {
    dashboard: "Dashboard",
    vacancies: "Vakansiyalar",
    candidates: "Candidatorlar",
    messages: "Xabarlar",
    company: "Kompaniya",
    support: "Járdem orayı",
    settings: "Sazlawlar",
    employerBadge: "Jumıs beriwshi",
    newVacancy: "+ Vakansiya jaylastırıw",
    pilotShort: "Biypul pilot rejimi",
    pilotBanner: (d) =>
      `Biypul pilot dáwiri: ${d} ge shekem barlıq múmkinshilikler biypul`,
    pilotSub: "Barlıq múmkinshilikler biypul",
  },
  ru: {
    dashboard: "Дашборд",
    vacancies: "Вакансии",
    candidates: "Кандидаты",
    messages: "Сообщения",
    company: "Компания",
    support: "Центр поддержки",
    settings: "Настройки",
    employerBadge: "Работодатель",
    newVacancy: "+ Новая вакансия",
    pilotShort: "Бесплатный пилотный доступ",
    pilotBanner: (d) =>
      `Бесплатный пилотный период: все функции бесплатны до ${d}`,
    pilotSub: "Все функции бесплатны",
  },
  en: {
    dashboard: "Dashboard",
    vacancies: "Vacancies",
    candidates: "Candidators",
    messages: "Messages",
    company: "Company",
    support: "Support Center",
    settings: "Settings",
    employerBadge: "Employer",
    newVacancy: "+ Post vacancy",
    pilotShort: "Free pilot access",
    pilotBanner: (d) => `Free pilot period: all features are free until ${d}`,
    pilotSub: "All features free",
  },
};

function NavIcon({ name, active }: { name: HrNavKey; active: boolean }) {
  const cls = active
    ? "text-[#18181B] dark:text-white"
    : "text-[#71717A] dark:text-[#9898A6]";
  const common = {
    width: 17,
    height: 17,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: `shrink-0 ${cls}`,
  };

  if (name === "dashboard") {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (name === "vacancies") {
    return (
      <svg {...common}>
        <rect x="2" y="7" width="20" height="14" rx="2" />
        <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      </svg>
    );
  }
  if (name === "candidates") {
    return (
      <svg {...common}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  if (name === "messages") {
    return (
      <svg {...common}>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    );
  }
  if (name === "company") {
    return (
      <svg {...common}>
        <path d="M3 21h18" />
        <path d="M5 21V7l8-4v18" />
        <path d="M19 21V11l-6-4" />
        <path d="M9 9h.01" />
        <path d="M9 13h.01" />
        <path d="M9 17h.01" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  );
}

export function HrShell({
  locale,
  active,
  companyName,
  title,
  subtitle,
  pilotUntilFormatted,
  showNewVacancyBtn = true,
  headerActions,
  children,
}: {
  locale: SkillTestLocale;
  active: HrNavKey;
  companyName: string;
  title: string;
  subtitle?: string;
  pilotUntilFormatted?: string | null;
  showNewVacancyBtn?: boolean;
  headerActions?: ReactNode;
  children: ReactNode;
}) {
  const c = NAV_COPY[locale];
  const initials =
    companyName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] ?? "")
      .join("")
      .toUpperCase() || "HR";

  const mainItems: Array<{ key: HrNavKey; href: string; label: string }> = [
    { key: "dashboard", href: "/account", label: c.dashboard },
    { key: "vacancies", href: "/company/vacancies", label: c.vacancies },
    { key: "candidates", href: "/company/students", label: c.candidates },
    { key: "messages", href: "/chat", label: c.messages },
    { key: "company", href: "/company", label: c.company },
  ];

  return (
    <div className="min-h-[calc(100vh-74px)] bg-[#F7F8FC] text-[#18181B] dark:bg-[#121216] dark:text-[#F4F4F6]">
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Left Sidebar — Clean White / Obsidian Dark + Soft Active State */}
        <aside className="flex shrink-0 flex-col justify-between border-b border-[#ECEEF5] bg-white px-4 py-4 lg:min-h-[calc(100vh-74px)] lg:w-60 lg:border-r lg:border-b-0 lg:px-4 lg:py-6 dark:border-[#272730] dark:bg-[#1A1A20]">
          <div className="space-y-5">
            <Link
              href="/account"
              className="hidden items-center gap-2.5 px-2 lg:flex"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#F97316] text-sm font-black text-white shadow-xs">
                C
              </span>
              <span className="text-base font-extrabold tracking-tight text-[#18181B] dark:text-white">
                Candidator
              </span>
            </Link>

            <nav className="flex flex-wrap gap-1 lg:flex-col">
              {mainItems.map((item) => {
                const isActive = item.key === active;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-colors ${
                      isActive
                        ? "bg-[#F2F3F9] font-bold text-[#18181B] dark:bg-[#24242D] dark:text-white"
                        : "text-[#636675] hover:bg-[#F7F8FC] hover:text-[#18181B] dark:text-[#9898A6] dark:hover:bg-[#22222A] dark:hover:text-white"
                    }`}
                  >
                    <NavIcon name={item.key} active={isActive} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="my-2.5 hidden border-t border-[#ECEEF5] lg:block dark:border-[#272730]" />

              <Link
                href="/support"
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-colors ${
                  active === "support"
                    ? "bg-[#F2F3F9] font-bold text-[#18181B] dark:bg-[#24242D] dark:text-white"
                    : "text-[#636675] hover:bg-[#F7F8FC] hover:text-[#18181B] dark:text-[#9898A6] dark:hover:bg-[#22222A] dark:hover:text-white"
                }`}
              >
                <NavIcon name="support" active={active === "support"} />
                <span>{c.support}</span>
              </Link>

              <Link
                href="/company"
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-[#636675] transition-colors hover:bg-[#F7F8FC] hover:text-[#18181B] dark:text-[#9898A6] dark:hover:bg-[#22222A] dark:hover:text-white"
              >
                <svg
                  aria-hidden
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0 text-[#71717A] dark:text-[#9898A6]"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                <span>{c.settings}</span>
              </Link>
            </nav>
          </div>

          <div className="mt-4 hidden rounded-2xl border border-[#ECEEF5] bg-[#F7F8FC] p-3.5 lg:block dark:border-[#272730] dark:bg-[#121216]">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
                {c.pilotShort}
              </p>
              <svg
                aria-hidden
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#71717A"
                strokeWidth="2"
                className="shrink-0"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[#71717A] dark:text-[#9898A6]">
              {pilotUntilFormatted ? c.pilotBanner(pilotUntilFormatted) : c.pilotSub}
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {/* Top Header */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEEF5] pb-5 dark:border-[#272730]">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#18181B] sm:text-2xl dark:text-[#F4F4F6]">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-0.5 text-xs font-medium text-[#71717A] dark:text-[#9898A6]">
                  {subtitle}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {headerActions}
              {showNewVacancyBtn ? (
                <Link
                  href="/company/vacancies/new"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[#A5A6F6] px-4 text-xs font-extrabold text-[#18181B] shadow-[0_2px_10px_-2px_rgba(165,166,246,0.65)] transition hover:bg-[#9495F2]"
                >
                  {c.newVacancy}
                </Link>
              ) : null}
              <div className="hidden items-center gap-2 rounded-full border border-[#ECEEF5] bg-white px-3 py-1.5 sm:inline-flex dark:border-[#272730] dark:bg-[#1A1A20]">
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#FDECE4] text-[10px] font-extrabold text-[#D85A28]">
                  {initials}
                </span>
                <span className="text-xs font-bold text-[#18181B] dark:text-[#F4F4F6]">
                  {companyName}
                </span>
                <span className="text-[11px] text-[#71717A] dark:text-[#9898A6]">
                  · {c.employerBadge}
                </span>
              </div>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
