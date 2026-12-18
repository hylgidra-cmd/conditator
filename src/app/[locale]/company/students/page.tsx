import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { requireCompanyPage } from "@/backend/company/page";
import { db } from "@/backend/db";
import { getVacancyRankedCandidates } from "@/backend/match/vacancy-fit";
import { formatPilotDate, getFreePilotUntil } from "@/backend/settings/pilot";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { HrCandidatesBoard } from "@/frontend/components/company/hr-candidates-board";
import { HrShell } from "@/frontend/components/company/hr-shell";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("CompanyStudents");
  return { title: t("title") };
}

export default async function CompanyStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ vacancyId?: string }>;
}) {
  const { company } = await requireCompanyPage();
  const locale = await getLocale();
  const langKey: SkillTestLocale =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const t = await getTranslations("Company");
  const tStudents = await getTranslations("CompanyStudents");

  const companyName = company.name?.trim() || "Candidator";
  const pilotUntilFormatted = formatPilotDate(await getFreePilotUntil());

  if (company.approval !== "APPROVED") {
    return (
      <HrShell
        locale={langKey}
        active="candidates"
        companyName={companyName}
        title={tStudents("title")}
        pilotUntilFormatted={pilotUntilFormatted}
      >
        <div className="rounded-2xl border border-[#ece6e0] bg-white p-6 text-sm font-medium text-[#57504a]">
          {t(`status.${company.approval}`)}
          <div className="mt-4">
            <Link
              href="/company"
              className="inline-flex rounded-xl bg-[#1c1917] px-4 py-2 text-xs font-bold text-white"
            >
              {t("title")}
            </Link>
          </div>
        </div>
      </HrShell>
    );
  }

  const { vacancyId } = await searchParams;
  const companyVacancies = await db.vacancy.findMany({
    where: { companyId: company.id },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 50,
  });

  const selectedVacancy =
    (vacancyId ? companyVacancies.find((v) => v.id === vacancyId) : null) ??
    companyVacancies.find((v) => v.status === "ACTIVE") ??
    companyVacancies[0] ??
    null;

  const initialResult = selectedVacancy
    ? await getVacancyRankedCandidates(selectedVacancy, {
        limit: selectedVacancy.candidatesNeeded ?? 5,
        minScore: Math.max(50, selectedVacancy.minMatchPct ?? 50),
        locale: langKey,
      })
    : null;

  const subtitleByLocale: Record<SkillTestLocale, string> = {
    uz: "Vakansiya bo'yicha eng mos nomzodlar",
    kk: "Vakansiya boyınsha eń sáykes candidatorlar",
    ru: "Лучшие кандидаты по выбранной вакансии",
    en: "Top matching candidates for your vacancy",
  };

  return (
    <HrShell
      locale={langKey}
      active="candidates"
      companyName={companyName}
      title={tStudents("title")}
      subtitle={subtitleByLocale[langKey]}
      pilotUntilFormatted={pilotUntilFormatted}
    >
      <HrCandidatesBoard
        locale={langKey}
        vacancies={companyVacancies.map((v) => ({
          id: v.id,
          title: v.title,
          location: v.location,
          candidatesNeeded: v.candidatesNeeded ?? 5,
        }))}
        initialVacancyId={selectedVacancy?.id ?? null}
        initialCandidates={initialResult?.candidates ?? []}
        initialStats={initialResult?.stats ?? null}
      />
    </HrShell>
  );
}
