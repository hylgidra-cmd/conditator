import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { route } from "@/backend/http/route";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import {
  getUserSkillTests,
  listSkillTestCatalog,
} from "@/backend/skill-tests/service";

function parseLocale(raw: string | null): SkillTestLocale {
  return raw === "kk" || raw === "ru" || raw === "en" ? raw : "uz";
}

export const GET = route(async (request) => {
  const user = await requireRole(request, "STUDENT", "ADMIN");
  const locale = parseLocale(request.nextUrl.searchParams.get("locale"));
  const [catalog, results] = await Promise.all([
    Promise.resolve(listSkillTestCatalog(locale)),
    getUserSkillTests(user.id, locale),
  ]);
  return NextResponse.json({ catalog, results });
});
