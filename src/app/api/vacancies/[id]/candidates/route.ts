import type { SkillTestLevel } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireApprovedCompany } from "@/backend/company/access";
import { db } from "@/backend/db";
import { route } from "@/backend/http/route";
import { getVacancyRankedCandidates } from "@/backend/match/vacancy-fit";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { getOwnVacancy } from "@/backend/vacancy/service";

function parseLocale(raw: string | null): SkillTestLocale {
  return raw === "kk" || raw === "ru" || raw === "en" ? raw : "uz";
}

function parseTestLevel(raw: string | null): SkillTestLevel | null {
  if (raw === "BEGINNER" || raw === "INTERMEDIATE" || raw === "ADVANCED") {
    return raw;
  }
  return null;
}

/**
 * GET /api/vacancies/[id]/candidates?limit=5&minTestLevel=INTERMEDIATE&locale=uz
 * TZ-4 1-band: match_score bo'yicha kamayish tartibida, faqat >= 50%, eng ko'pi limit ta.
 */
export const GET = route<{ params: Promise<{ id: string }> }>(
  async (request, { params }) => {
    const { company } = await requireApprovedCompany(request);
    const { id } = await params;
    const vacancy = await getOwnVacancy(company.id, id);

    const sp = request.nextUrl.searchParams;
    const rawLimit = Number(sp.get("limit"));
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1 && rawLimit <= 50
        ? Math.floor(rawLimit)
        : (vacancy.candidatesNeeded ?? 5);

    if (
      sp.get("saveLimit") === "1" &&
      limit !== vacancy.candidatesNeeded
    ) {
      await db.vacancy.update({
        where: { id: vacancy.id },
        data: { candidatesNeeded: limit },
      });
    }

    const locale = parseLocale(sp.get("locale"));
    const minTestLevel = parseTestLevel(sp.get("minTestLevel"));

    const result = await getVacancyRankedCandidates(vacancy, {
      limit,
      minScore: Math.max(50, vacancy.minMatchPct ?? 50),
      minTestLevel,
      locale,
    });

    return NextResponse.json({
      vacancyId: vacancy.id,
      candidatesNeeded: limit,
      candidates: result.candidates,
      stats: result.stats,
    });
  },
);
