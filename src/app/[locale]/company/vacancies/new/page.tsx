import { getLocale, getTranslations } from "next-intl/server";
import { requireCompanyPage } from "@/backend/company/page";
import { db } from "@/backend/db";
import { formatPilotDate, getFreePilotUntil } from "@/backend/settings/pilot";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { formValuesFrom } from "@/backend/vacancy/form";
import { vacancyView } from "@/backend/vacancy/service";
import { HrShell } from "@/frontend/components/company/hr-shell";
import {
  EMPTY_VACANCY,
  VacancyForm,
} from "@/frontend/components/vacancy/vacancy-form";

/** Yangi talab. `?from=<id>` bo'lsa, o'z talabining nusxasi bilan to'ldiriladi. */
export default async function NewVacancyPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { company } = await requireCompanyPage();
  const locale = await getLocale();
  const langKey: SkillTestLocale =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const t = await getTranslations("Vacancies");
  const { from } = await searchParams;
  const [source, pilotDateRaw] = await Promise.all([
    from
      ? db.vacancy.findFirst({ where: { id: from, companyId: company.id } })
      : Promise.resolve(null),
    getFreePilotUntil(),
  ]);

  return (
    <HrShell
      locale={langKey}
      active="vacancies"
      companyName={company.name?.trim() || "Candidator"}
      title={t("list.new")}
      pilotUntilFormatted={formatPilotDate(pilotDateRaw)}
      showNewVacancyBtn={false}
    >
      <VacancyForm
        initial={source ? formValuesFrom(vacancyView(source)) : EMPTY_VACANCY}
        initialCompanyName={company.name ?? ""}
      />
    </HrShell>
  );
}
