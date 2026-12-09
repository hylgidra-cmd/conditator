import { type NextRequest, NextResponse } from "next/server";
import { LIMITS, rateLimit } from "@/backend/auth/rate-limit";
import { requireCompany } from "@/backend/company/access";
import { sendVacancyMatchesEmail } from "@/backend/email/candidate-matches-email";
import { parseJson } from "@/backend/http/errors";
import { route } from "@/backend/http/route";
import { pageSchema, vacancyInputSchema } from "@/backend/vacancy/schema";
import {
  createVacancy,
  listVacancies,
  vacancyView,
} from "@/backend/vacancy/service";

/** Kompaniyaning talablar tarixi (sahifalangan). Tasdiqlanmagan kompaniya ham ko'radi. */
export const GET = route(async (request: NextRequest) => {
  const { company } = await requireCompany(request);
  const page = pageSchema.parse(request.nextUrl.searchParams.get("page"));
  return NextResponse.json(await listVacancies(company.id, page));
});

export const POST = route(async (request: NextRequest) => {
  const { company } = await requireCompany(request);
  rateLimit(`vacancy:${company.id}`, LIMITS.vacancyWrite);
  const input = await parseJson(request, vacancyInputSchema);
  const vacancy = await createVacancy(company.id, input);

  // Tasdiqlangan kompaniya yangi vakansiya ochganda mos CV egalari darhol emailga yuboriladi.
  let emailedMatchesCount = 0;
  if (company.approval === "APPROVED") {
    try {
      const emailRes = await Promise.race([
        sendVacancyMatchesEmail(vacancy.id, { limit: 6 }),
        new Promise<{ sent: false; count: 0 }>((resolve) =>
          setTimeout(() => resolve({ sent: false, count: 0 }), 7000),
        ),
      ]);
      if (emailRes.sent) emailedMatchesCount = emailRes.count;
    } catch (err) {
      console.error("Vacancy creation match email error:", err);
    }
  }

  return NextResponse.json(
    { vacancy: vacancyView(vacancy), emailedMatchesCount },
    { status: 201 },
  );
});
