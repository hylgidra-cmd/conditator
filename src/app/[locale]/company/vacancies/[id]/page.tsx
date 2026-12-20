import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { requireCompanyPage } from "@/backend/company/page";
import { db } from "@/backend/db";
import { formatPilotDate, getFreePilotUntil } from "@/backend/settings/pilot";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { formValuesFrom } from "@/backend/vacancy/form";
import { vacancyView } from "@/backend/vacancy/service";
import { HrShell } from "@/frontend/components/company/hr-shell";
import { VacancyForm } from "@/frontend/components/vacancy/vacancy-form";

export default async function EditVacancyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { company } = await requireCompanyPage();
  const locale = await getLocale();
  const langKey: SkillTestLocale =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const t = await getTranslations("Vacancies");
  const { id } = await params;
  const [vacancy, pilotDateRaw] = await Promise.all([
    db.vacancy.findFirst({
      where: { id, companyId: company.id },
    }),
    getFreePilotUntil(),
  ]);
  if (!vacancy) notFound();

  return (
    <HrShell
      locale={langKey}
      active="vacancies"
      companyName={company.name?.trim() || "Candidator"}
      title={vacancy.title}
      pilotUntilFormatted={formatPilotDate(pilotDateRaw)}
      showNewVacancyBtn={false}
    >
      <VacancyForm
        initial={formValuesFrom(vacancyView(vacancy))}
        initialCompanyName={company.name ?? ""}
        vacancyId={vacancy.id}
        matchesHref={`/company/students?vacancyId=${vacancy.id}`}
        matchesLabel={t("list.candidates")}
      />
    </HrShell>
  );
}
