import { NextResponse } from "next/server";
import { route } from "@/backend/http/route";
import { loadProfessionAreas } from "@/backend/skill-templates/professions";
import type { SupportedLocale } from "@/backend/skill-templates/service";

function parseLocale(raw: string | null): SupportedLocale {
  return raw === "kk" || raw === "ru" || raw === "en" ? raw : "uz";
}

export const GET = route(async (request) => {
  const locale = parseLocale(request.nextUrl.searchParams.get("locale"));
  const areas = await loadProfessionAreas(locale);
  const res = NextResponse.json({ areas });
  res.headers.set(
    "Cache-Control",
    "public, s-maxage=3600, stale-while-revalidate=86400",
  );
  return res;
});
