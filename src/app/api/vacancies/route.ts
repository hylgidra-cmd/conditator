import { after, type NextRequest, NextResponse } from "next/server";
import { LIMITS, rateLimit } from "@/backend/auth/rate-limit";
import { requireCompany } from "@/backend/company/access";
import { sendVacancyMatchesEmail } from "@/backend/email/candidate-matches-email";
import { parseJson } from "@/backend/http/errors";
import { ApiError } from "@/backend/http/errors";
import { route } from "@/backend/http/route";
import { db } from "@/backend/db";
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
  const resolvedCompanyName =
    input.companyName?.trim() || company.name?.trim() || "";
  if (resolvedCompanyName.length < 2) {
    throw new ApiError(400, "VALIDATION", { companyName: "FIELD_REQUIRED" });
  }
  if (input.companyName?.trim() && input.companyName.trim() !== company.name) {
    await db.company.update({
      where: { id: company.id },
      data: { name: input.companyName.trim() },
    });
  }
  const vacancy = await createVacancy(company.id, input);

  // Tasdiqlangan kompaniya yangi vakansiya ochganda mos CV egalari orqa fonda darhol emailga yuboriladi.
  if (company.approval === "APPROVED") {
    after(async () => {
      await sendVacancyMatchesEmail(vacancy.id, { limit: 6 }).catch((err) => {
        console.error("Vacancy creation match email error:", err);
      });
    });
  }

  return NextResponse.json({ vacancy: vacancyView(vacancy) }, { status: 201 });
});
