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

const SIDEBAR_COPY: Record<
  SkillTestLocale,
  { poolTitle: string; candidatesUnit: string; poolHint: string }
> = {
  uz: {
    poolTitle: "Bu sohada hozir",
    candidatesUnit: "nomzod",
    poolHint: "Vakansiya joylangach, 50%+ mos nomzodlar avtomatik saralanadi.",
  },
  kk: {
    poolTitle: "Usı tarawda házir",
    candidatesUnit: "kandidat",
    poolHint: "Vakansiya jaylastırılǵannan soń 50%+ sáykes kandidatlar avtomat saralanadı.",
  },
  ru: {
    poolTitle: "Сейчас в базе",
    candidatesUnit: "кандидатов",
    poolHint: "После публикации кандидаты с совпадением 50%+ подберутся автоматически.",
  },
  en: {
    poolTitle: "Currently in pool",
    candidatesUnit: "candidates",
    poolHint: "Once published, candidates matching 50%+ will be ranked automatically.",
  },
};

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
  const sc = SIDEBAR_COPY[langKey];
  const t = await getTranslations("Vacancies");
  const { from } = await searchParams;
  const [source, pilotDateRaw, activeCvCount] = await Promise.all([
    from
      ? db.vacancy.findFirst({ where: { id: from, companyId: company.id } })
      : Promise.resolve(null),
    getFreePilotUntil(),
    db.cv.count({
      where: {
        savedAt: { not: null },
        isVisible: true,
        user: { status: "ACTIVE" },
      },
    }),
  ]);
  const poolCountLabel = `${activeCvCount} ${sc.candidatesUnit}`;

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
        initial={
          source ? formValuesFrom(vacancyView(source)) : EMPTY_VACANCY
        }
        initialCompanyName={company.name ?? ""}
        poolCard={{
          title: sc.poolTitle,
          countLabel: poolCountLabel,
          hint: sc.poolHint,
        }}
      />
    </HrShell>
  );
}
