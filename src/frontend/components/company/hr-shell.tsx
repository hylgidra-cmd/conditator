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
    employerBadge: "Employer",
    newVacancy: "+ Post vacancy",
    pilotShort: "Free pilot access",
    pilotBanner: (d) => `Free pilot period: all features are free until ${d}`,
    pilotSub: "All features free",
  },
};

export function HrShell({
  locale,
  active,
  companyName,
  title,
  subtitle,
  pilotUntilFormatted,
  headerActions,
  children,
}: {
  locale: SkillTestLocale;
  active: HrNavKey;
  companyName: string;
  title: string;
  subtitle?: string;
  pilotUntilFormatted?: string | null;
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
    <div className="min-h-[calc(100vh-74px)] bg-[#faf8f6] text-[#1c1917]">
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Left Sidebar (PDF design) */}
        <aside className="flex shrink-0 flex-col justify-between border-b border-[#ece6e0] bg-[#fcfaf8] px-4 py-4 lg:min-h-[calc(100vh-74px)] lg:w-60 lg:border-r lg:border-b-0 lg:px-4 lg:py-6">
          <div className="space-y-4">
            <nav className="flex flex-wrap gap-1 lg:flex-col">
              {mainItems.map((item) => {
                const isActive = item.key === active;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${
                      isActive
                        ? "bg-[#efeae5] text-[#1c1917]"
                        : "text-[#6b635c] hover:bg-[#f4efe9] hover:text-[#1c1917]"
                    }`}
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="my-2 hidden border-t border-[#ece6e0] lg:block" />

              <Link
                href="/support"
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors ${
                  active === "support"
                    ? "bg-[#efeae5] text-[#1c1917]"
                    : "text-[#6b635c] hover:bg-[#f4efe9] hover:text-[#1c1917]"
                }`}
              >
                <span>{c.support}</span>
              </Link>
            </nav>
          </div>

          <div className="mt-4 hidden rounded-2xl border border-[#ece6e0] bg-white p-3.5 lg:block">
            <p className="text-xs font-extrabold text-[#1c1917]">
              {c.pilotShort}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-[#6b635c]">
              {pilotUntilFormatted ? c.pilotBanner(pilotUntilFormatted) : c.pilotSub}
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {/* Top Header */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#1c1917] sm:text-2xl">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-0.5 text-xs font-medium text-[#787069]">
                  {subtitle}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {headerActions}
              <Link
                href="/company/vacancies/new"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#1c1917] px-4 text-xs font-extrabold text-white transition hover:bg-[#332e2b]"
              >
                {c.newVacancy}
              </Link>
              <div className="hidden items-center gap-2 rounded-full border border-[#ece6e0] bg-white px-3 py-1.5 sm:inline-flex">
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#fbece3] text-[10px] font-extrabold text-[#d8530e]">
                  {initials}
                </span>
                <span className="text-xs font-bold text-[#1c1917]">
                  {companyName}
                </span>
                <span className="text-[11px] text-[#8c847e]">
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
