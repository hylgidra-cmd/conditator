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
      <div className="grid gap-5 xl:grid-cols-[1fr_290px]">
        <div className="min-w-0">
          <VacancyForm
            initial={
              source ? formValuesFrom(vacancyView(source)) : EMPTY_VACANCY
            }
            initialCompanyName={company.name ?? ""}
          />
        </div>

        {/* Right Lavender Pool Card (Mockup #6 & #10) */}
        <aside className="space-y-4">
          <div className="rounded-2xl bg-[#A5A6F6] p-5 text-[#18181B] shadow-[0_6px_20px_-6px_rgba(165,166,246,0.65)] xl:sticky xl:top-24">
            <p className="text-xs font-extrabold text-[#18181B]/80">
              {sc.poolTitle}
            </p>
            <div className="my-4 flex justify-center">
              <svg
                aria-hidden
                width="116"
                height="92"
                viewBox="0 0 120 96"
                fill="none"
              >
                <rect x="22" y="12" width="54" height="68" rx="8" fill="#FFF7F2" stroke="#18181B" strokeWidth="2" />
                <circle cx="42" cy="34" r="9" fill="#F08A5D" stroke="#18181B" strokeWidth="2" />
                <path d="M56 30h12M56 38h10M34 52h30M34 60h22" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
                <circle cx="84" cy="54" r="17" fill="#FFFFFF" stroke="#18181B" strokeWidth="2" />
                <path d="M96 66l11 11" stroke="#18181B" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </div>
            <p className="text-2xl font-black tracking-tight tabular-nums">
              {poolCountLabel}
            </p>
            <p className="mt-2 text-xs leading-relaxed font-medium text-[#18181B]/80">
              {sc.poolHint}
            </p>
          </div>
        </aside>
      </div>
    </HrShell>
  );
}
