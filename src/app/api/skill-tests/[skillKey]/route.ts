import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { route } from "@/backend/http/route";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { getSkillTestQuestions } from "@/backend/skill-tests/service";

function parseLocale(raw: string | null): SkillTestLocale {
  return raw === "kk" || raw === "ru" || raw === "en" ? raw : "uz";
}

export const GET = route<{ params: Promise<{ skillKey: string }> }>(
  async (request, context) => {
    await requireRole(request, "STUDENT", "ADMIN");
    const { skillKey } = await context.params;
    const locale = parseLocale(request.nextUrl.searchParams.get("locale"));
    return NextResponse.json(getSkillTestQuestions(skillKey, locale));
  },
);
