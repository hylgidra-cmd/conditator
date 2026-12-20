"use client";

import { useState } from "react";
import type {
  RankedVacancyCandidate,
  VacancyFieldStats,
} from "@/backend/match/vacancy-fit";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { HrShell } from "@/frontend/components/company/hr-shell";
import { AnimatedNumber } from "@/frontend/components/ds/motion";
import { Link } from "@/i18n/navigation";

export type HrDashboardVacancyStats = {
  vacancyId: string;
  vacancyTitle: string;
  candidatesNeeded: number;
  stats: VacancyFieldStats;
};

export type HrMonthlyPoint = {
  monthIndex: number;
  apps: number;
  viewed: number;
  isCurrent: boolean;
};

const MONTH_LABELS: Record<SkillTestLocale, readonly string[]> = {
  uz: ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"],
  kk: ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"],
  ru: ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

const COPY: Record<
  SkillTestLocale,
  {
    welcome: (name: string) => string;
    subtitle: string;
    exportBtn: string;
    kpiActive: string;
    kpiActiveSub: string;
    kpiApps: string;
    kpiAppsSub: string;
    kpiField: string;
    kpiAvg: string;
    kpiAvgSub: string;
    chartTitle: string;
    chartApps: string;
    chartViewed: string;
    fieldBlockTitle: string;
    fieldLine: (field: string, total: number, b80: number, b50: number, b0: number) => string;
    topTitle: (title: string) => string;
    viewAll: string;
    colNum: string;
    colCandidate: string;
    colMatch: string;
    colSkills: string;
    colTests: string;
    noTests: string;
    emptyTitle: string;
    emptyDesc: string;
    postBtn: string;
  }
> = {
  uz: {
    welcome: (n) => `Xush kelibsiz, ${n}`,
    subtitle: "Vakansiyalar va eng mos nomzodlar bo'yicha umumiy ko'rinish",
    exportBtn: "Hisobot yuklash",
    kpiActive: "Faol vakansiyalar",
    kpiActiveSub: "hozir ochiq",
    kpiApps: "Yangi arizalar",
    kpiAppsSub: "jami arizalar",
    kpiField: "Sohadagi nomzodlar",
    kpiAvg: "O'rtacha moslik",
    kpiAvgSub: "eng mos nomzodlar",
    chartTitle: "Arizalar va ko'rilgan CV'lar",
    chartApps: "Arizalar",
    chartViewed: "Ko'rilgan CV",
    fieldBlockTitle: "Vakansiyalar holati",
    fieldLine: (f, t, b80, b50, b0) =>
      `${f} bo'yicha ${t} nomzod: 80–100% — ${b80} ta, 50–79% — ${b50} ta, 50% dan past — ${b0} ta`,
    topTitle: (title) => `Eng mos nomzodlar · ${title}`,
    viewAll: "Hammasi →",
    colNum: "#",
    colCandidate: "Nomzod",
    colMatch: "Moslik",
    colSkills: "Ko'nikma",
    colTests: "Test belgilari",
    noTests: "Test topshirmagan",
    emptyTitle: "Nomzodlarni ko'rish uchun vakansiya joylang",
    emptyDesc: "Birinchi vakansiyangizni joylang — eng mos nomzodlar shu yerda ko'rinadi.",
    postBtn: "+ Vakansiya joylash",
  },
  kk: {
    welcome: (n) => `Xosh keldińiz, ${n}`,
    subtitle: "Vakansiyalar hám eń sáykes candidatorlar boyınsha ulıwma kórinis",
    exportBtn: "Esabat júklew",
    kpiActive: "Aktiv vakansiyalar",
    kpiActiveSub: "házir ashıq",
    kpiApps: "Jańa arzalar",
    kpiAppsSub: "jámi arzalar",
    kpiField: "Tarawdaǵı candidatorlar",
    kpiAvg: "Ortasha sáykeslik",
    kpiAvgSub: "eń sáykes candidatorlar",
    chartTitle: "Arzalar hám kórilgen CV'ler",
    chartApps: "Arzalar",
    chartViewed: "Kórilgen CV",
    fieldBlockTitle: "Vakansiyalar jaǵdayı",
    fieldLine: (f, t, b80, b50, b0) =>
      `${f} boyınsha ${t} kandidat: 80–100% — ${b80}, 50–79% — ${b50}, 50% ten tómen — ${b0}`,
    topTitle: (title) => `Eń sáykes candidatorlar · ${title}`,
    viewAll: "Barlıǵı →",
    colNum: "#",
    colCandidate: "Kandidat",
    colMatch: "Sáykeslik",
    colSkills: "Kónlikpe",
    colTests: "Test belgileri",
    noTests: "Test tapsırmaǵan",
    emptyTitle: "Candidatorlardı kóriw ushın vakansiya jaylastırıń",
    emptyDesc: "Birinshi vakansiyańızdı jaylastırıń — eń sáykes candidatorlar usı jerde kórinedi.",
    postBtn: "+ Vakansiya jaylastırıw",
  },
  ru: {
    welcome: (n) => `Добро пожаловать, ${n}`,
    subtitle: "Сводка по активным вакансиям и лучшим кандидатам",
    exportBtn: "Скачать отчёт",
    kpiActive: "Активные вакансии",
    kpiActiveSub: "открыты сейчас",
    kpiApps: "Новые отклики",
    kpiAppsSub: "всего откликов",
    kpiField: "Кандидаты в сфере",
    kpiAvg: "Среднее совпадение",
    kpiAvgSub: "лучшие кандидаты",
    chartTitle: "Отклики и просмотренные CV",
    chartApps: "Отклики",
    chartViewed: "Просмотрено CV",
    fieldBlockTitle: "Статус вакансий",
    fieldLine: (f, t, b80, b50, b0) =>
      `${f}: ${t} кандидатов — 80–100%: ${b80}, 50–79%: ${b50}, ниже 50%: ${b0}`,
    topTitle: (title) => `Лучшие кандидаты · ${title}`,
    viewAll: "Все →",
    colNum: "#",
    colCandidate: "Кандидат",
    colMatch: "Совпадение",
    colSkills: "Навыки",
    colTests: "Значки тестов",
    noTests: "Тесты не пройдены",
    emptyTitle: "Опубликуйте вакансию, чтобы видеть кандидатов",
    emptyDesc: "Создайте первую вакансию — лучшие кандидаты появятся здесь.",
    postBtn: "+ Новая вакансия",
  },
  en: {
    welcome: (n) => `Welcome, ${n}`,
    subtitle: "Overview of your active vacancies and top matching candidates",
    exportBtn: "Download report",
    kpiActive: "Active vacancies",
    kpiActiveSub: "currently open",
    kpiApps: "New applications",
    kpiAppsSub: "total applications",
    kpiField: "Candidates in field",
    kpiAvg: "Average match",
    kpiAvgSub: "top candidates",
    chartTitle: "Applications & viewed CVs",
    chartApps: "Applications",
    chartViewed: "Viewed CVs",
    fieldBlockTitle: "Vacancy status",
    fieldLine: (f, t, b80, b50, b0) =>
      `${f}: ${t} candidates — 80–100%: ${b80}, 50–79%: ${b50}, below 50%: ${b0}`,
    topTitle: (title) => `Top candidates · ${title}`,
    viewAll: "View all →",
    colNum: "#",
    colCandidate: "Candidate",
    colMatch: "Match",
    colSkills: "Skills",
    colTests: "Test badges",
    noTests: "No tests taken",
    emptyTitle: "Post a vacancy to see top candidates",
    emptyDesc: "Publish your first vacancy — top matched candidates will appear here.",
    postBtn: "+ Post vacancy",
  },
};

export function HrDashboardView({
  locale,
  companyName,
  pilotUntilFormatted,
  activeVacanciesCount,
  applicationsCount,
  viewedCvsCount,
  monthlySeries,
  primaryVacancyId,
  primaryVacancyTitle,
  primaryFieldStats,
  activeVacancyStats,
  topCandidates,
}: {
  locale: SkillTestLocale;
  companyName: string;
  pilotUntilFormatted: string | null;
  activeVacanciesCount: number;
  applicationsCount: number;
  viewedCvsCount: number;
  monthlySeries: HrMonthlyPoint[];
  primaryVacancyId: string | null;
  primaryVacancyTitle: string | null;
  primaryFieldStats: VacancyFieldStats | null;
  activeVacancyStats: HrDashboardVacancyStats[];
  topCandidates: RankedVacancyCandidate[];
}) {
  const c = COPY[locale];
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const monthNames = MONTH_LABELS[locale];
  const maxBar = Math.max(
    1,
    ...monthlySeries.map((m) => Math.max(m.apps, m.viewed)),
  );
  const avgMatch =
    topCandidates.length > 0
      ? Math.round(
          topCandidates.reduce((acc, x) => acc + x.matchScore, 0) /
            topCandidates.length,
        )
      : 0;

  return (
    <HrShell
      locale={locale}
      active="dashboard"
      companyName={companyName}
      title={c.welcome(companyName)}
      subtitle={c.subtitle}
      pilotUntilFormatted={pilotUntilFormatted}
      headerActions={
        <Link
          href="/company/stats"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E5E7F0] bg-white px-3.5 text-xs font-bold text-[#18181B] transition hover:bg-[#F7F8FC] dark:border-[#272730] dark:bg-[#1A1A20] dark:text-[#F4F4F6] dark:hover:bg-[#24242D]"
        >
          <svg
            aria-hidden
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>{c.exportBtn}</span>
        </Link>
      }
    >
      {/* 4 KPI Cards — Periwinkle Lavender Hero Card + 3 Crisp White/Dark Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative overflow-hidden rounded-2xl bg-[#A5A6F6] p-5 text-[#18181B] shadow-[0_6px_20px_-6px_rgba(165,166,246,0.65)] transition-transform duration-200 hover:-translate-y-0.5">
          <div className="flex items-start justify-between">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white/90 text-[#18181B] shadow-xs">
              <svg
                aria-hidden
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="2" y="7" width="20" height="14" rx="2" />
                <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
              </svg>
            </span>
            <svg
              aria-hidden
              width="52"
              height="44"
              viewBox="0 0 64 54"
              fill="none"
              className="opacity-90"
            >
              <rect x="14" y="6" width="32" height="38" rx="5" fill="#FFF7F2" stroke="#18181B" strokeWidth="1.8" />
              <path d="M22 18h16M22 25h12M22 32h14" stroke="#18181B" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="48" cy="36" r="10" fill="#F08A5D" stroke="#18181B" strokeWidth="1.8" />
              <path d="M44 36l3 3 5-6" stroke="#18181B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="mt-4 text-xs font-bold text-[#18181B]/80">{c.kpiActive}</p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-3xl font-black tracking-tight tabular-nums">
              <AnimatedNumber value={activeVacanciesCount} />
            </span>
            <span className="rounded-full bg-white/40 px-2 py-0.5 text-[11px] font-bold text-[#18181B]">
              {c.kpiActiveSub}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECEEF5] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A5A6F6] dark:border-[#272730] dark:bg-[#1A1A20]">
          <p className="text-xs font-bold text-[#71717A] dark:text-[#9898A6]">{c.kpiApps}</p>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <p className="text-3xl font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                <AnimatedNumber value={applicationsCount} />
              </p>
              <p className="mt-1 text-xs text-[#8E92A4]">{c.kpiAppsSub}</p>
            </div>
            <span className="rounded-full bg-[#F2F3F9] px-2.5 py-0.5 text-[11px] font-bold text-[#5A5CE6] dark:bg-[#A5A6F6]/15 dark:text-[#A5A6F6]">
              ↗
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECEEF5] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A5A6F6] dark:border-[#272730] dark:bg-[#1A1A20]">
          <p className="text-xs font-bold text-[#71717A] dark:text-[#9898A6]">{c.kpiField}</p>
          <p className="mt-3 text-3xl font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
            <AnimatedNumber value={primaryFieldStats?.total ?? 0} />
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#71717A] dark:text-[#9898A6]">
            {primaryFieldStats
              ? `80%+: ${primaryFieldStats.buckets["80-100"]} · 50–79%: ${primaryFieldStats.buckets["50-79"]} · <50%: ${primaryFieldStats.buckets["0-49"]}`
              : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#ECEEF5] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A5A6F6] dark:border-[#272730] dark:bg-[#1A1A20]">
          <p className="text-xs font-bold text-[#71717A] dark:text-[#9898A6]">{c.kpiAvg}</p>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <p className="text-3xl font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                <AnimatedNumber value={avgMatch} suffix="%" />
              </p>
              <p className="mt-1 text-xs text-[#8E92A4]">{c.kpiAvgSub}</p>
            </div>
            <span className="rounded-full bg-[#FDECE4] px-2.5 py-0.5 text-[11px] font-bold text-[#D85A28] dark:bg-[#F08A5D]/15 dark:text-[#F08A5D]">
              {avgMatch >= 80 ? "80%+" : "50%+"}
            </span>
          </div>
        </div>
      </div>

      {/* Middle Row: 12-Month Grouped Bar Chart + Vacancy Status Progress Bars (Mockup #1, #2, #8, #9) */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.45fr_1fr]">
        {/* Left: Arizalar va ko'rilgan CV'lar */}
        <div className="rounded-2xl border border-[#ECEEF5] bg-white p-5 dark:border-[#272730] dark:bg-[#1A1A20]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
                {c.chartTitle}
              </h2>
              <div className="mt-1.5 flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#71717A] dark:text-[#9898A6]">
                  <span className="inline-block size-2 rounded-full bg-[#F08A5D]" />
                  {c.chartApps}{" "}
                  <strong className="font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                    {applicationsCount}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#71717A] dark:text-[#9898A6]">
                  <span className="inline-block size-2 rounded-full bg-[#A5A6F6]" />
                  {c.chartViewed}{" "}
                  <strong className="font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                    {viewedCvsCount}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex h-44 items-end gap-1.5 sm:gap-2.5">
            {monthlySeries.map((pt, idx) => {
              const appH =
                pt.apps > 0 ? Math.max(14, Math.round((pt.apps / maxBar) * 100)) : 8;
              const viewH =
                pt.viewed > 0
                  ? Math.max(12, Math.round((pt.viewed / maxBar) * 100))
                  : 6;
              const isHighlighted = pt.isCurrent || hoveredMonth === idx;
              return (
                <div
                  key={`${pt.monthIndex}-${idx}`}
                  onMouseEnter={() => setHoveredMonth(idx)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-2"
                >
                  {hoveredMonth === idx ? (
                    <div className="pointer-events-none absolute -top-9 z-20 rounded-lg border border-[#ECEEF5] bg-[#18181B] px-2 py-1 text-[10px] font-bold whitespace-nowrap text-white shadow-lg dark:border-[#272730]">
                      {monthNames[pt.monthIndex]}: {pt.apps} / {pt.viewed}
                    </div>
                  ) : null}
                  <div className="flex h-full w-full items-end justify-center gap-0.5 sm:gap-1">
                    <div
                      className={`w-1.5 rounded-t-full transition-all duration-500 ease-out sm:w-2.5 ${
                        isHighlighted
                          ? "bg-[#F08A5D]"
                          : "bg-[#E2E4EE] dark:bg-[#F08A5D]/65"
                      }`}
                      style={{ height: `${appH}%` }}
                    />
                    <div
                      className={`w-1.5 rounded-t-full transition-all duration-500 ease-out sm:w-2.5 ${
                        isHighlighted
                          ? "bg-[#A5A6F6]"
                          : "bg-[#ECEEF5] dark:bg-[#A5A6F6]/65"
                      }`}
                      style={{ height: `${viewH}%` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-semibold transition-colors ${
                      isHighlighted
                        ? "font-extrabold text-[#18181B] dark:text-white"
                        : "text-[#8E92A4]"
                    }`}
                  >
                    {monthNames[pt.monthIndex]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Vakansiyalar holati */}
        <div className="rounded-2xl border border-[#ECEEF5] bg-white p-5 dark:border-[#272730] dark:bg-[#1A1A20]">
          <h2 className="text-sm font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
            {c.fieldBlockTitle}
          </h2>
          {activeVacancyStats.length === 0 ? (
            <p className="mt-6 text-center text-xs text-[#71717A] dark:text-[#9898A6]">
              {c.emptyDesc}
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {activeVacancyStats.slice(0, 4).map((item, idx) => {
                const highCount = item.stats.buckets["80-100"];
                const needed = Math.max(1, item.candidatesNeeded);
                const pct = Math.min(100, Math.round((highCount / needed) * 100));
                const barColor =
                  idx % 3 === 0
                    ? "bg-[#A5A6F6]"
                    : idx % 3 === 1
                      ? "bg-[#F08A5D]"
                      : "bg-[#71717A] dark:bg-[#F4F4F6]";
                return (
                  <div key={item.vacancyId}>
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
                          {item.vacancyTitle}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-[#71717A] dark:text-[#9898A6]">
                          {c.fieldLine(
                            item.stats.field,
                            item.stats.total,
                            item.stats.buckets["80-100"],
                            item.stats.buckets["50-79"],
                            item.stats.buckets["0-49"],
                          )}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#ECEEF5] dark:bg-[#272730]">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Top Matching Candidates Table (Mockup #2 & #8) */}
      <div className="mt-5 rounded-2xl border border-[#ECEEF5] bg-white p-5 dark:border-[#272730] dark:bg-[#1A1A20]">
        {!primaryVacancyId ? (
          <div className="py-8 text-center">
            <h2 className="text-base font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
              {c.emptyTitle}
            </h2>
            <p className="mt-1 text-xs text-[#71717A] dark:text-[#9898A6]">{c.emptyDesc}</p>
            <Link
              href="/company/vacancies/new"
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#A5A6F6] px-5 text-xs font-extrabold text-[#18181B] hover:bg-[#9495F2]"
            >
              {c.postBtn}
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
                {c.topTitle(primaryVacancyTitle ?? "")}
              </h2>
              <Link
                href={`/company/students?vacancyId=${primaryVacancyId}`}
                className="text-xs font-bold text-[#6C6CE5] hover:underline dark:text-[#A5A6F6]"
              >
                {c.viewAll}
              </Link>
            </div>

            {topCandidates.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#71717A] dark:text-[#9898A6]">
                {c.emptyDesc}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="border-b border-[#ECEEF5] text-[11px] font-semibold text-[#8E92A4] dark:border-[#272730]">
                    <tr>
                      <th className="py-2.5 pr-3">{c.colNum}</th>
                      <th className="py-2.5 pr-3">{c.colCandidate}</th>
                      <th className="py-2.5 pr-3">{c.colMatch}</th>
                      <th className="py-2.5 pr-3">{c.colSkills}</th>
                      <th className="py-2.5">{c.colTests}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2F3F9] dark:divide-[#272730]">
                    {topCandidates.map((cand, idx) => (
                      <tr key={cand.cvId} className="hover:bg-[#F7F8FC]/80 dark:hover:bg-[#22222A]">
                        <td className="py-3.5 pr-3 font-semibold text-[#8E92A4]">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 pr-3">
                          <Link
                            href={`/company/vacancies/${primaryVacancyId}/candidates/${cand.cvId}`}
                            className="inline-flex items-center gap-2.5 font-bold text-[#18181B] hover:text-[#5A5CE6] dark:text-[#F4F4F6] dark:hover:text-[#A5A6F6]"
                          >
                            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[#FDECE4] text-[10px] font-extrabold text-[#D85A28]">
                              {cand.initials}
                            </span>
                            <span>{cand.fullName}</span>
                          </Link>
                        </td>
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-28 overflow-hidden rounded-full bg-[#ECEEF5] dark:bg-[#272730]">
                              <div
                                className={`h-full rounded-full ${
                                  cand.matchScore >= 80
                                    ? "bg-[#A5A6F6]"
                                    : "bg-[#F08A5D]"
                                }`}
                                style={{ width: `${cand.matchScore}%` }}
                              />
                            </div>
                            <span className="font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                              {cand.matchScore}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 pr-3 font-bold text-[#71717A] tabular-nums dark:text-[#9898A6]">
                          {cand.skillsMatched}/{cand.skillsTotal}
                        </td>
                        <td className="py-3.5">
                          {cand.skillTests.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {cand.skillTests.map((t) => (
                                <span
                                  key={t.skillKey}
                                  className="rounded-lg border border-[#ECEEF5] bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#18181B] dark:border-[#272730] dark:bg-[#22222A] dark:text-[#F4F4F6]"
                                >
                                  ✓ {t.skillName} · {t.levelLabel}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="rounded-lg bg-[#FDECE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#B85227] dark:bg-[#F08A5D]/15 dark:text-[#F08A5D]">
                              {c.noTests}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </HrShell>
  );
}
