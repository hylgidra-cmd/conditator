import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { requireCompanyPage } from "@/backend/company/page";
import { db } from "@/backend/db";
import { formatDate } from "@/backend/format-date";
import { getVacancyRankedCandidates } from "@/backend/match/vacancy-fit";
import { formatPilotDate, getFreePilotUntil } from "@/backend/settings/pilot";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { HrShell } from "@/frontend/components/company/hr-shell";
import {
  HrVacanciesBoard,
  type HrVacancyTableRow,
} from "@/frontend/components/company/hr-vacancies-board";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Header");
  return { title: t("vacancies") };
}

export default async function VacanciesPage() {
  const { company } = await requireCompanyPage();
  const locale = await getLocale();
  const langKey: SkillTestLocale =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const t = await getTranslations("Vacancies");
  const tWork = await getTranslations("StudentCv.workTypes");

  const [vacancies, pilotUntilRaw] = await Promise.all([
    db.vacancy.findMany({
      where: { companyId: company.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    getFreePilotUntil(),
  ]);

  const ids = vacancies.map((v) => v.id);
  const [appRows, matchedPairs] = await Promise.all([
    ids.length > 0
      ? db.vacancyApplication.groupBy({
          by: ["vacancyId"],
          where: {
            vacancyId: { in: ids },
            cv: { savedAt: { not: null }, user: { status: "ACTIVE" } },
          },
          _count: { _all: true },
        })
      : [],
    Promise.all(
      vacancies.map(async (v) => {
        if (v.status === "CLOSED" || v.status === "CANCELLED") {
          return [v.id, 0] as const;
        }
        const { candidates } = await getVacancyRankedCandidates(v, {
          limit: v.candidatesNeeded ?? 5,
          minScore: Math.max(50, v.minMatchPct ?? 50),
          locale: langKey,
        });
        return [v.id, candidates.length] as const;
      }),
    ),
  ]);

  const appMap = new Map(appRows.map((r) => [r.vacancyId, r._count._all]));
  const matchMap = new Map(matchedPairs);

  const tableRows: HrVacancyTableRow[] = vacancies.map((v) => {
    const salaryLabel =
      v.salaryFrom || v.salaryTo
        ? [
            v.salaryFrom ? v.salaryFrom.toLocaleString("en-US") : "",
            v.salaryTo ? `– ${v.salaryTo.toLocaleString("en-US")}` : "",
            v.currency,
          ]
            .filter(Boolean)
            .join(" ")
        : null;
    const subParts = [
      v.location,
      v.workType ? tWork(v.workType) : null,
      salaryLabel,
    ].filter(Boolean);

    return {
      id: v.id,
      title: v.title,
      subtitle: subParts.join(" · "),
      status: v.status,
      applicationsCount: appMap.get(v.id) ?? 0,
      matchedCount: matchMap.get(v.id) ?? 0,
      candidatesNeeded: v.candidatesNeeded ?? 5,
      createdDate: formatDate(v.createdAt),
    };
  });

  const activeCount = vacancies.filter((v) => v.status === "ACTIVE").length;
  const subSummary: Record<SkillTestLocale, string> = {
    uz: `${vacancies.length} ta vakansiya · ${activeCount} tasi faol`,
    kk: `${vacancies.length} vakansiya · ${activeCount} aktiv`,
    ru: `${vacancies.length} вакансий · ${activeCount} активных`,
    en: `${vacancies.length} vacancies · ${activeCount} active`,
  };

  return (
    <HrShell
      locale={langKey}
      active="vacancies"
      companyName={company.name?.trim() || "Candidator"}
      title={t("title")}
      subtitle={subSummary[langKey]}
      pilotUntilFormatted={formatPilotDate(pilotUntilRaw)}
    >
      <HrVacanciesBoard locale={langKey} initialRows={tableRows} />
    </HrShell>
  );
}
