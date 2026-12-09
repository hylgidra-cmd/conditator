import { NextResponse } from "next/server";
import { LIMITS, rateLimit } from "@/backend/auth/rate-limit";
import { requireApprovedCompany } from "@/backend/company/access";
import { sendVacancyMatchesEmail } from "@/backend/email/candidate-matches-email";
import { ApiError } from "@/backend/http/errors";
import { route } from "@/backend/http/route";
import { getOwnVacancy } from "@/backend/vacancy/service";

type Context = { params: Promise<{ id: string }> };

/** Kompaniya xohlagan paytda mos CV lar ro'yxatini o'z emailiga qayta yuborishi mumkin. */
export const POST = route<Context>(async (request, { params }) => {
  const { company } = await requireApprovedCompany(request);
  const vacancy = await getOwnVacancy(company.id, (await params).id);
  rateLimit(`match-email:${company.id}`, LIMITS.sendCode);

  const res = await sendVacancyMatchesEmail(vacancy.id, { limit: 6 });
  if (!res.sent) {
    if (res.reason === "EMAIL_NOT_CONFIGURED") {
      throw new ApiError(503, "EMAIL_UNAVAILABLE");
    }
    return NextResponse.json({ ok: true, sent: false, count: 0 });
  }
  return NextResponse.json({ ok: true, sent: true, count: res.count });
});
