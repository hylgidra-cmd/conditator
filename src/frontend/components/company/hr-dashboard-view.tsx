"use client";

import type {
  RankedVacancyCandidate,
  VacancyFieldStats,
} from "@/backend/match/vacancy-fit";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { HrShell } from "@/frontend/components/company/hr-shell";
import { Link } from "@/i18n/navigation";

export type HrDashboardVacancyStats = {
  vacancyId: string;
  vacancyTitle: string;
  stats: VacancyFieldStats;
};

const COPY: Record<
  SkillTestLocale,
  {
    welcome: (name: string) => string;
    subtitle: string;
    kpiActive: string;
    kpiActiveSub: string;
    kpiApps: string;
    kpiAppsSub: string;
    kpiField: string;
    kpiAvg: string;
    kpiAvgSub: string;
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
    kpiActive: "Faol vakansiyalar",
    kpiActiveSub: "hozir ochiq",
    kpiApps: "Yangi arizalar",
    kpiAppsSub: "jami arizalar",
    kpiField: "Sohadagi nomzodlar",
    kpiAvg: "O'rtacha moslik",
    kpiAvgSub: "eng mos nomzodlar",
    fieldBlockTitle: "Faol vakansiyalar bo'yicha soha statistikasi",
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
    kpiActive: "Aktiv vakansiyalar",
    kpiActiveSub: "házir ashıq",
    kpiApps: "Jańa arzalar",
    kpiAppsSub: "jámi arzalar",
    kpiField: "Tarawdaǵı candidatorlar",
    kpiAvg: "Ortasha sáykeslik",
    kpiAvgSub: "eń sáykes candidatorlar",
    fieldBlockTitle: "Aktiv vakansiyalar boyınsha taraw statistikası",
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
    kpiActive: "Активные вакансии",
    kpiActiveSub: "открыты сейчас",
    kpiApps: "Новые отклики",
    kpiAppsSub: "всего откликов",
    kpiField: "Кандидаты в сфере",
    kpiAvg: "Среднее совпадение",
    kpiAvgSub: "лучшие кандидаты",
    fieldBlockTitle: "Статистика по сферам активных вакансий",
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
    kpiActive: "Active vacancies",
    kpiActiveSub: "currently open",
    kpiApps: "New applications",
    kpiAppsSub: "total applications",
    kpiField: "Candidates in field",
    kpiAvg: "Average match",
    kpiAvgSub: "top candidates",
    fieldBlockTitle: "Field statistics by active vacancy",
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
  primaryVacancyId: string | null;
  primaryVacancyTitle: string | null;
  primaryFieldStats: VacancyFieldStats | null;
  activeVacancyStats: HrDashboardVacancyStats[];
  topCandidates: RankedVacancyCandidate[];
}) {
  const c = COPY[locale];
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
    >
      {/* 4 KPI Cards (PDF Page 1 — without crossed-out middle charts) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#ece6e0] bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-[#787069]">{c.kpiActive}</p>
          <p className="mt-2 text-3xl font-extrabold text-[#1c1917] tabular-nums">
            {activeVacanciesCount}
          </p>
          <p className="mt-1 text-xs text-[#8c847e]">{c.kpiActiveSub}</p>
        </div>

        <div className="rounded-2xl border border-[#ece6e0] bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-[#787069]">{c.kpiApps}</p>
          <p className="mt-2 text-3xl font-extrabold text-[#1c1917] tabular-nums">
            {applicationsCount}
          </p>
          <p className="mt-1 text-xs text-[#8c847e]">{c.kpiAppsSub}</p>
        </div>

        <div className="rounded-2xl border border-[#ece6e0] bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-[#787069]">{c.kpiField}</p>
          <p className="mt-2 text-3xl font-extrabold text-[#1c1917] tabular-nums">
            {primaryFieldStats?.total ?? 0}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#787069]">
            {primaryFieldStats
              ? `80%+: ${primaryFieldStats.buckets["80-100"]} · 50–79%: ${primaryFieldStats.buckets["50-79"]} · <50%: ${primaryFieldStats.buckets["0-49"]}`
              : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#ece6e0] bg-white p-5 shadow-xs">
          <p className="text-xs font-bold text-[#787069]">{c.kpiAvg}</p>
          <p className="mt-2 text-3xl font-extrabold text-[#1c1917] tabular-nums">
            {avgMatch}%
          </p>
          <p className="mt-1 text-xs text-[#8c847e]">{c.kpiAvgSub}</p>
        </div>
      </div>

      {/* Per-Active-Vacancy Field Stats (TZ-4 #1 — numbers only, no CVs) */}
      {activeVacancyStats.length > 0 ? (
        <div className="mt-5 rounded-2xl border border-[#ece6e0] bg-white p-5 shadow-xs">
          <h2 className="text-sm font-extrabold text-[#1c1917]">
            {c.fieldBlockTitle}
          </h2>
          <ul className="mt-3 space-y-2">
            {activeVacancyStats.map((item) => (
              <li
                key={item.vacancyId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#fcfaf8] px-3.5 py-2.5 text-xs"
              >
                <span className="font-bold text-[#1c1917]">
                  {item.vacancyTitle}
                </span>
                <span className="font-medium text-[#57504a]">
                  {c.fieldLine(
                    item.stats.field,
                    item.stats.total,
                    item.stats.buckets["80-100"],
                    item.stats.buckets["50-79"],
                    item.stats.buckets["0-49"],
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Top Matching Candidates Table (PDF Page 1) */}
      <div className="mt-5 rounded-2xl border border-[#ece6e0] bg-white p-5 shadow-xs">
        {!primaryVacancyId ? (
          <div className="py-8 text-center">
            <h2 className="text-base font-extrabold text-[#1c1917]">
              {c.emptyTitle}
            </h2>
            <p className="mt-1 text-xs text-[#6b635c]">{c.emptyDesc}</p>
            <Link
              href="/company/vacancies/new"
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#1c1917] px-5 text-xs font-extrabold text-white hover:bg-[#332e2b]"
            >
              {c.postBtn}
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-[#1c1917]">
                {c.topTitle(primaryVacancyTitle ?? "")}
              </h2>
              <Link
                href={`/company/students?vacancyId=${primaryVacancyId}`}
                className="text-xs font-bold text-[#d8530e] hover:underline"
              >
                {c.viewAll}
              </Link>
            </div>

            {topCandidates.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#787069]">
                {c.emptyDesc}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-xs">
                  <thead className="border-b border-[#f0eae4] text-[11px] font-bold text-[#8c847e]">
                    <tr>
                      <th className="py-2 pr-3">{c.colNum}</th>
                      <th className="py-2 pr-3">{c.colCandidate}</th>
                      <th className="py-2 pr-3">{c.colMatch}</th>
                      <th className="py-2 pr-3">{c.colSkills}</th>
                      <th className="py-2">{c.colTests}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2ece6]">
                    {topCandidates.map((cand, idx) => (
                      <tr key={cand.cvId} className="hover:bg-[#fcfaf8]">
                        <td className="py-3 pr-3 font-bold text-[#8c847e]">
                          {idx + 1}
                        </td>
                        <td className="py-3 pr-3">
                          <Link
                            href={`/company/vacancies/${primaryVacancyId}/candidates/${cand.cvId}`}
                            className="font-extrabold text-[#1c1917] hover:text-[#d8530e]"
                          >
                            {cand.fullName}
                          </Link>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <div className="h-2 w-28 overflow-hidden rounded-full bg-[#f0eae4]">
                              <div
                                className={`h-full rounded-full ${
                                  cand.matchScore >= 80
                                    ? "bg-emerald-600"
                                    : "bg-amber-500"
                                }`}
                                style={{ width: `${cand.matchScore}%` }}
                              />
                            </div>
                            <span className="font-extrabold text-[#1c1917] tabular-nums">
                              {cand.matchScore}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 pr-3 font-bold text-[#57504a] tabular-nums">
                          {cand.skillsMatched}/{cand.skillsTotal}
                        </td>
                        <td className="py-3">
                          {cand.skillTests.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {cand.skillTests.map((t) => (
                                <span
                                  key={t.skillKey}
                                  className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700"
                                >
                                  ✓ {t.skillName} · {t.levelLabel}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[#8c847e]">{c.noTests}</span>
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
