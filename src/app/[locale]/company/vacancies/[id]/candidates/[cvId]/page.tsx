import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LIMITS, rateLimit } from "@/backend/auth/rate-limit";
import { companyAccess } from "@/backend/company/access";
import { requireCompanyPage } from "@/backend/company/page";
import { getCvDocumentLabels } from "@/backend/cv-document/labels";
import { loadVisibleCvDocument } from "@/backend/cv-document/load";
import { db } from "@/backend/db";
import { formatDate } from "@/backend/format-date";
import { ApiError } from "@/backend/http/errors";
import { getDecision } from "@/backend/match/decision";
import { computeVacancyCvFit } from "@/backend/match/vacancy-fit";
import { isCvLockedForCompany } from "@/backend/payment/service";
import { formatPilotDate, getFreePilotUntil } from "@/backend/settings/pilot";
import {
  matchSkillToTestKey,
  SKILL_TEST_CATALOG,
  type SkillTestLocale,
} from "@/backend/skill-tests/catalog";
import { getUserSkillTests } from "@/backend/skill-tests/service";
import { CandidateActions } from "@/frontend/components/company/candidate-actions";
import { CompanySubscribeButton } from "@/frontend/components/company/company-subscription-plans";
import { HrShell } from "@/frontend/components/company/hr-shell";
import { CvDocument } from "@/frontend/components/cv-document/cv-document";
import { DecisionButtons } from "@/frontend/components/match/decision-buttons";
import { FormAlert } from "@/frontend/components/ui/form";
import { Link } from "@/i18n/navigation";

const COPY: Record<
  SkillTestLocale,
  {
    pageTitle: string;
    matchTitle: (v: string) => string;
    skillsRatio: (m: number, t: number) => string;
    colSkill: string;
    colStatus: string;
    colVerify: string;
    statusMatch: string;
    statusMiss: string;
    shownInCv: string;
    missingInCv: string;
    testsTitle: string;
    notTaken: string;
    historyTitle: string;
    submitted: string;
    viewed: string;
    stage: string;
    pending: string;
  }
> = {
  uz: {
    pageTitle: "Nomzod CV",
    matchTitle: (v) => `Vakansiyaga moslik: ${v}`,
    skillsRatio: (m, t) => `${m} / ${t} ko'nikma mos`,
    colSkill: "Ko'nikma",
    colStatus: "Holat",
    colVerify: "Tasdiq",
    statusMatch: "Mos",
    statusMiss: "Yo'q",
    shownInCv: "CV'da ko'rsatilgan",
    missingInCv: "CV'da topilmadi",
    testsTitle: "Test natijalari",
    notTaken: "Topshirilmagan",
    historyTitle: "Ariza tarixi",
    submitted: "Yuborildi",
    viewed: "Ko'rildi",
    stage: "Holat",
    pending: "kutilmoqda",
  },
  kk: {
    pageTitle: "Kandidat CV",
    matchTitle: (v) => `Vakansiyaǵa sáykeslik: ${v}`,
    skillsRatio: (m, t) => `${m} / ${t} kónlikpe sáykes`,
    colSkill: "Kónlikpe",
    colStatus: "Jaǵday",
    colVerify: "Tastıyıqlaw",
    statusMatch: "Sáykes",
    statusMiss: "Joq",
    shownInCv: "CV'da kórsetilgen",
    missingInCv: "CV'da tabılmadı",
    testsTitle: "Test nátiyjeleri",
    notTaken: "Tapsırılmaǵan",
    historyTitle: "Arza tariyxı",
    submitted: "Jiberildi",
    viewed: "Kórildi",
    stage: "Jaǵday",
    pending: "kútilmekte",
  },
  ru: {
    pageTitle: "CV кандидата",
    matchTitle: (v) => `Совпадение с вакансией: ${v}`,
    skillsRatio: (m, t) => `${m} / ${t} навыков совпало`,
    colSkill: "Навык",
    colStatus: "Статус",
    colVerify: "Подтверждение",
    statusMatch: "Есть",
    statusMiss: "Нет",
    shownInCv: "Указано в CV",
    missingInCv: "Не найдено в CV",
    testsTitle: "Результаты тестов",
    notTaken: "Не пройден",
    historyTitle: "История отклика",
    submitted: "Отправлен",
    viewed: "Просмотрен",
    stage: "Этап",
    pending: "ожидается",
  },
  en: {
    pageTitle: "Candidate CV",
    matchTitle: (v) => `Vacancy match: ${v}`,
    skillsRatio: (m, t) => `${m} / ${t} skills matched`,
    colSkill: "Skill",
    colStatus: "Status",
    colVerify: "Verification",
    statusMatch: "Match",
    statusMiss: "Missing",
    shownInCv: "Listed in CV",
    missingInCv: "Not listed",
    testsTitle: "Test results",
    notTaken: "Not taken",
    historyTitle: "Application history",
    submitted: "Submitted",
    viewed: "Viewed",
    stage: "Stage",
    pending: "pending",
  },
};

export default async function CandidatePage({
  params,
}: {
  params: Promise<{ id: string; cvId: string }>;
}) {
  const { company, locale } = await requireCompanyPage();
  const cLang: SkillTestLocale =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const c = COPY[cLang];
  const t = await getTranslations("Candidate");
  const tStatus = await getTranslations("Company.status");
  const tErrors = await getTranslations("Errors");
  const tCompany = await getTranslations("Company");
  const { id, cvId } = await params;

  const [vacancy, pilotDateRaw] = await Promise.all([
    db.vacancy.findFirst({
      where: { id, companyId: company.id },
      select: {
        id: true,
        title: true,
        companyId: true,
        skills: true,
        location: true,
        workType: true,
      },
    }),
    getFreePilotUntil(),
  ]);
  if (!vacancy) notFound();
  const pilotDate = formatPilotDate(pilotDateRaw);

  const back = (
    <Link
      href={`/company/students?vacancyId=${vacancy.id}`}
      className="inline-flex h-10 items-center rounded-xl border border-[#E5E7F0] bg-white px-3.5 text-xs font-bold text-[#18181B] transition hover:bg-[#F7F8FC]"
    >
      {t("back")}
    </Link>
  );

  if (!companyAccess(company).canViewCvs) {
    return (
      <HrShell
        locale={cLang}
        active="candidates"
        companyName={company.name?.trim() || "Candidator"}
        title={c.pageTitle}
        subtitle={t("forVacancy", { title: vacancy.title })}
        pilotUntilFormatted={pilotDate}
        showNewVacancyBtn={false}
        headerActions={back}
      >
        <FormAlert>
          {tStatus(company.approval === "REJECTED" ? "REJECTED" : "PENDING")}
        </FormAlert>
      </HrShell>
    );
  }

  const [
    isLocked,
    rawCv,
    stageRecord,
    likesCount,
    hasLiked,
    application,
  ] = await Promise.all([
    isCvLockedForCompany(cvId, company.id, vacancy.id),
    db.cv.findFirst({
      where: {
        id: cvId,
        savedAt: { not: null },
        user: { status: "ACTIVE" },
        OR: [
          { isVisible: true },
          { applications: { some: { vacancy: { companyId: company.id } } } },
        ],
      },
      select: {
        id: true,
        userId: true,
        title: true,
        skills: true,
        searchText: true,
        location: true,
        workTypes: true,
        data: true,
      },
    }),
    db.candidateStage.findUnique({
      where: {
        vacancyId_cvId: {
          vacancyId: vacancy.id,
          cvId,
        },
      },
    }),
    db.candidateLike.count({ where: { cvId } }),
    db.candidateLike.findUnique({
      where: {
        companyId_cvId: {
          companyId: company.id,
          cvId,
        },
      },
    }),
    db.vacancyApplication.findUnique({
      where: {
        vacancyId_cvId: {
          vacancyId: vacancy.id,
          cvId,
        },
      },
      select: { createdAt: true, status: true },
    }),
  ]);

  const conv = rawCv
    ? await db.conversation.findFirst({
        where: {
          companyId: company.id,
          vacancyId: vacancy.id,
          studentId: rawCv.userId,
        },
        select: { id: true },
      })
    : null;

  const cv = await loadVisibleCvDocument(cvId, {
    isLocked,
    appliedCompanyId: company.id,
  });
  if (!cv) notFound();

  try {
    rateLimit(`company-cv:${company.id}`, LIMITS.companyCvView);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return (
      <HrShell
        locale={cLang}
        active="candidates"
        companyName={company.name?.trim() || "Candidator"}
        title={c.pageTitle}
        pilotUntilFormatted={pilotDate}
        showNewVacancyBtn={false}
        headerActions={back}
      >
        <FormAlert>{tErrors("RATE_LIMITED")}</FormAlert>
      </HrShell>
    );
  }

  await db.cvView.create({ data: { cvId: cv.id, companyId: company.id } });
  const [labels, decision, skillTests] = await Promise.all([
    getCvDocumentLabels(cv.language),
    getDecision(vacancy.id, cv.id),
    rawCv ? getUserSkillTests(rawCv.userId, cLang) : Promise.resolve([]),
  ]);

  const skillTestByKey = new Map(skillTests.map((st) => [st.skillKey, st]));
  const verifiedKeys = new Set(skillTests.map((st) => st.skillKey));
  const vacancyFit = rawCv
    ? computeVacancyCvFit(vacancy, rawCv, verifiedKeys)
    : null;

  const displayName = cv.data.fullName ?? t("noName");
  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] ?? "")
      .join("")
      .toUpperCase() || "CV";
  const metaLine = [
    rawCv?.title,
    cv.data.location,
    cv.data.education[0]?.institution,
  ]
    .filter(Boolean)
    .join(" · ");
  const lockedPdfLabel = tCompany("buySubBtn");

  const skillRows = vacancyFit
    ? [
        ...vacancyFit.matchedSkills.map((sk) => {
          const testKey = matchSkillToTestKey(sk);
          const badge = testKey ? skillTestByKey.get(testKey) : undefined;
          return {
            skill: sk,
            matched: true,
            statusLabel: c.statusMatch,
            verifyLabel: badge
              ? `✓ Test · ${badge.levelLabel}`
              : c.shownInCv,
            isVerified: Boolean(badge),
          };
        }),
        ...vacancyFit.missingSkills.map((sk) => ({
          skill: sk,
          matched: false,
          statusLabel: c.statusMiss,
          verifyLabel: c.missingInCv,
          isVerified: false,
        })),
      ]
    : [];

  const testSidebarRows = SKILL_TEST_CATALOG.map((def) => {
    const res = skillTestByKey.get(def.key);
    return {
      key: def.key,
      name: def.name[cLang],
      taken: Boolean(res),
      badge: res ? `${res.levelLabel} · ${res.score}/${res.total}` : c.notTaken,
    };
  });

  const matchPctLabel = vacancyFit ? `${vacancyFit.matchScore}%` : "0%";
  const matchRatioLabel = vacancyFit
    ? c.skillsRatio(vacancyFit.skillsMatched, vacancyFit.skillsTotal)
    : "";
  const matchTitleLabel = c.matchTitle(vacancy.title);
  const submittedDate = application
    ? formatDate(application.createdAt)
    : c.pending;
  const viewedDate = formatDate(new Date());
  const stageLabel = stageRecord?.stage ?? application?.status ?? c.pending;

  return (
    <HrShell
      locale={cLang}
      active="candidates"
      companyName={company.name?.trim() || "Candidator"}
      title={c.pageTitle}
      subtitle={t("forVacancy", { title: vacancy.title })}
      pilotUntilFormatted={pilotDate}
      showNewVacancyBtn={false}
      headerActions={back}
    >
      <div className="space-y-5">
        {/* Candidate Header Card (Mockup #4 & #12) */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ECEEF5] bg-white p-5 dark:border-[#272730] dark:bg-[#1A1A20]">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-[#FDECE4] text-sm font-extrabold text-[#D85A28]">
              {initials}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
                {displayName}
              </h2>
              {metaLine ? (
                <p className="mt-0.5 truncate text-xs text-[#71717A] dark:text-[#9898A6]">
                  {metaLine}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLocked ? (
              <CompanySubscribeButton
                label={lockedPdfLabel}
                vacancyId={vacancy.id}
                cvId={cv.id}
              />
            ) : (
              <a
                href={`/api/cv/${cv.id}/pdf?vacancyId=${vacancy.id}`}
                className="inline-flex h-10 items-center rounded-xl bg-[#A5A6F6] px-4 text-xs font-extrabold text-[#18181B] transition hover:bg-[#9495F2]"
              >
                {t("download")}
              </a>
            )}
          </div>
        </section>

        {/* Actions & Decision Row */}
        <CandidateActions
          vacancyId={vacancy.id}
          cvId={cv.id}
          initialStage={stageRecord?.stage ?? "NEW"}
          initialLikes={likesCount}
          initialLiked={Boolean(hasLiked)}
          isLocked={isLocked}
          candidateName={cv.data.fullName ?? undefined}
          conversationId={conv?.id ?? null}
        />

        <DecisionButtons
          vacancyId={vacancy.id}
          cvId={cv.id}
          initial={decision}
        />

        {/* 2-Column Main: Lavender Match Table + CV | Right Test Results & History */}
        <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
          <div className="space-y-5">
            {/* Periwinkle Lavender Match Breakdown Card (Mockup #5) */}
            {vacancyFit ? (
              <section className="rounded-2xl bg-[#A5A6F6] p-5 text-[#18181B] shadow-[0_6px_20px_-6px_rgba(165,166,246,0.65)]">
                <p className="text-xs font-bold text-[#18181B]/80">
                  {matchTitleLabel}
                </p>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-4xl font-black tracking-tight tabular-nums">
                    {matchPctLabel}
                  </span>
                  <span className="text-xs font-bold text-[#18181B]/80">
                    {matchRatioLabel}
                  </span>
                </div>

                {skillRows.length > 0 ? (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#18181B]/15 text-[11px] font-bold text-[#18181B]/70">
                        <tr>
                          <th className="py-2 pr-3">{c.colSkill}</th>
                          <th className="py-2 pr-3">{c.colStatus}</th>
                          <th className="py-2">{c.colVerify}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#18181B]/10">
                        {skillRows.map((row) => (
                          <tr key={row.skill}>
                            <td className="py-2.5 pr-3 font-bold">
                              {row.skill}
                            </td>
                            <td className="py-2.5 pr-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  row.matched
                                    ? "bg-white text-[#18181B]"
                                    : "bg-[#FDECE4] text-[#B85227]"
                                }`}
                              >
                                {row.statusLabel}
                              </span>
                            </td>
                            <td className="py-2.5">
                              <span
                                className={
                                  row.isVerified
                                    ? "inline-flex rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-700"
                                    : "text-xs font-medium text-[#18181B]/85"
                                }
                              >
                                {row.verifyLabel}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </section>
            ) : null}

            {/* Full CV Document */}
            <div className="overflow-hidden rounded-2xl border border-[#ECEEF5] bg-white p-6 sm:p-[14mm] dark:border-[#272730] dark:bg-[#1A1A20]">
              <CvDocument cv={cv} labels={labels} />
            </div>
          </div>

          {/* Right Sidebar: Test Natijalari + Ariza Tarixi (Mockup #4 & #12) */}
          <aside className="space-y-4">
            <section className="rounded-2xl border border-[#ECEEF5] bg-white p-5 dark:border-[#272730] dark:bg-[#1A1A20]">
              <h3 className="text-sm font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
                {c.testsTitle}
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                {testSidebarRows.map((row) => (
                  <li
                    key={row.key}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-[#18181B] dark:text-[#F4F4F6]">
                      {row.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        row.taken
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-[#F2F3F9] text-[#71717A] dark:bg-[#22222A] dark:text-[#9898A6]"
                      }`}
                    >
                      {row.badge}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-[#ECEEF5] bg-white p-5 dark:border-[#272730] dark:bg-[#1A1A20]">
              <h3 className="text-sm font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
                {c.historyTitle}
              </h3>
              <dl className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="rounded-full bg-[#F2F3F9] px-2.5 py-0.5 font-bold text-[#52525B] dark:bg-[#22222A] dark:text-[#D4D4DC]">
                    {c.submitted}
                  </dt>
                  <dd className="font-semibold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                    {submittedDate}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="rounded-full bg-[#E8ECFF] px-2.5 py-0.5 font-bold text-[#4A4ED6] dark:bg-[#A5A6F6]/20 dark:text-[#A5A6F6]">
                    {c.viewed}
                  </dt>
                  <dd className="font-semibold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                    {viewedDate}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="rounded-full bg-[#FDECE4] px-2.5 py-0.5 font-bold text-[#B85227] dark:bg-[#F08A5D]/20 dark:text-[#F08A5D]">
                    {c.stage}
                  </dt>
                  <dd className="font-semibold text-[#18181B] dark:text-[#F4F4F6]">{stageLabel}</dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      </div>
    </HrShell>
  );
}
