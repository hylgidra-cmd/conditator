import { after, NextResponse } from "next/server";
import { LIMITS, rateLimit } from "@/backend/auth/rate-limit";
import { requireCompany } from "@/backend/company/access";
import { sendVacancyUpdatedMatchesEmail } from "@/backend/email/candidate-matches-email";
import { db } from "@/backend/db";
import { ApiError, parseJson } from "@/backend/http/errors";
import { route } from "@/backend/http/route";
import { vacancyInputSchema } from "@/backend/vacancy/schema";
import {
  deleteVacancy,
  getOwnVacancy,
  updateVacancy,
  vacancyView,
} from "@/backend/vacancy/service";

type Context = { params: Promise<{ id: string }> };

/** Faqat o'z talabi; boshqa kompaniyaniki 404. */
export const GET = route<Context>(async (request, { params }) => {
  const { company } = await requireCompany(request);
  const vacancy = await getOwnVacancy(company.id, (await params).id);
  return NextResponse.json({ vacancy: vacancyView(vacancy) });
});

export const PUT = route<Context>(async (request, { params }) => {
  const { user, company } = await requireCompany(request);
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
  const vacancy = await updateVacancy(company.id, (await params).id, input);
  if (company.approval === "APPROVED" && vacancy.status === "ACTIVE") {
    after(async () => {
      await sendVacancyUpdatedMatchesEmail(vacancy.id, user.id).catch((err) => {
        console.error("Vacancy update match email error:", err);
      });
    });
  }
  return NextResponse.json({ vacancy: vacancyView(vacancy) });
});

export const DELETE = route<Context>(async (request, { params }) => {
  const { company } = await requireCompany(request);
  rateLimit(`vacancy:${company.id}`, LIMITS.vacancyWrite);
  await deleteVacancy(company.id, (await params).id);
  return NextResponse.json({ ok: true });
});
