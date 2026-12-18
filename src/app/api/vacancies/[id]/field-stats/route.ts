import { NextResponse } from "next/server";
import { requireApprovedCompany } from "@/backend/company/access";
import { route } from "@/backend/http/route";
import { getVacancyRankedCandidates } from "@/backend/match/vacancy-fit";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { getOwnVacancy } from "@/backend/vacancy/service";

function parseLocale(raw: string | null): SkillTestLocale {
  return raw === "kk" || raw === "ru" || raw === "en" ? raw : "uz";
}

/**
 * GET /api/vacancies/[id]/field-stats
 * TZ-4 1-band: vakansiya sohasi bo'yicha faqat raqamlar (CV larsiz).
 */
export const GET = route<{ params: Promise<{ id: string }> }>(
  async (request, { params }) => {
    const { company } = await requireApprovedCompany(request);
    const { id } = await params;
    const vacancy = await getOwnVacancy(company.id, id);
    const locale = parseLocale(request.nextUrl.searchParams.get("locale"));

    const { stats } = await getVacancyRankedCandidates(vacancy, {
      limit: 1,
      minScore: 50,
      locale,
    });

    return NextResponse.json(stats);
  },
);
