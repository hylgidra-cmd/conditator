import "server-only";
import type { Vacancy, WorkType } from "@prisma/client";
import { parsePrivacy, sanitizeCvData } from "@/backend/cv/privacy";
import { cvDataSchema } from "@/backend/cv/schema";
import { buildCandidateSummary, type SummaryLocale } from "@/backend/cv/summary";
import { db } from "@/backend/db";
import { emailConfigured } from "@/backend/env";
import { filterCandidates, vacancyTerms } from "@/backend/match/candidates";
import { isVacancyUnlocked } from "@/backend/payment/service";
import {
  getLocaleKey,
  PERSONALITY_TYPE_BY_CODE,
} from "@/backend/personality/catalog";
import { CANONICAL_SITE_URL } from "@/backend/seo";
import { sendMail } from "./mailer";

type EmailCandidateCard = {
  cvId: string;
  name: string;
  roleTitle: string;
  summary: string;
  badgeText: string | null;
  badgeTone: "orange" | "green";
  metaLine: string | null;
  skills: string[];
  viewUrl: string;
  isStrongMatch: boolean;
};

const WORK_TYPE_LABELS: Record<SummaryLocale, Record<WorkType, string>> = {
  kk: {
    FULL_TIME: "Tolıq jumıs",
    PART_TIME: "Yarım stavka",
    REMOTE: "Qashıqtan",
    INTERNSHIP: "Ámeliyat",
  },
  uz: {
    FULL_TIME: "To'liq ish",
    PART_TIME: "Yarim stavka",
    REMOTE: "Masofaviy",
    INTERNSHIP: "Amaliyot",
  },
  ru: {
    FULL_TIME: "Полный день",
    PART_TIME: "Частичная",
    REMOTE: "Удалённо",
    INTERNSHIP: "Стажировка",
  },
  en: {
    FULL_TIME: "Full time",
    PART_TIME: "Part time",
    REMOTE: "Remote",
    INTERNSHIP: "Internship",
  },
};

const COPY: Record<
  SummaryLocale,
  {
    subjectForVacancy: (title: string) => string;
    subjectNewCandidate: (title: string) => string;
    heading: string;
    subtitlePrefix: string;
    subtitleNewPrefix: string;
    topSectionTitle: string;
    otherSectionTitle: string;
    viewCvBtn: string;
    viewAllBtn: string;
    candidateFallback: string;
    footerLine: string;
    strongMatchBadge: string;
  }
> = {
  kk: {
    subjectForVacancy: (title) => `Sizge sáykes talabanlar: ${title} — Candidator`,
    subjectNewCandidate: (title) => `Jańa sáykes CV tabıldı: ${title} — Candidator`,
    heading: "Usınıs etilgen talabanlar",
    subtitlePrefix: "Tómendegi CV iyeleri sizdiń vakansiyańızǵa sáykes keliwi múmkin:",
    subtitleNewPrefix: "Vakansiyańızǵa sáykes keletuǵın jańa talaban CV si qosıldı:",
    topSectionTitle: "Eń sáykes talabanlar",
    otherSectionTitle: "Basqa talabanlar",
    viewCvBtn: "CV di kóriw",
    viewAllBtn: "Barlıq talabanlardı kóriw",
    candidateFallback: "Talaban",
    footerLine: "Bul xat Candidator.uz platformasınan avtomatikalıq túrde jiberildi.",
    strongMatchBadge: "Sáykes",
  },
  uz: {
    subjectForVacancy: (title) => `Vakansiyangizga mos nomzodlar: ${title} — Candidator`,
    subjectNewCandidate: (title) => `Yangi mos CV topildi: ${title} — Candidator`,
    heading: "Tavsiya etilgan nomzodlar",
    subtitlePrefix: "Quyidagi CV egalari sizning vakansiyangizga mos kelishi mumkin:",
    subtitleNewPrefix: "Vakansiyangizga mos keladigan yangi nomzod CV si qo'shildi:",
    topSectionTitle: "Eng mos nomzodlar",
    otherSectionTitle: "Boshqa nomzodlar",
    viewCvBtn: "CV ni ko'rish",
    viewAllBtn: "Barcha nomzodlarni ko'rish",
    candidateFallback: "Nomzod",
    footerLine: "Ushbu xat Candidator.uz platformasidan avtomatik tarzda yuborildi.",
    strongMatchBadge: "Mos",
  },
  ru: {
    subjectForVacancy: (title) => `Подходящие кандидаты на вакансию: ${title} — Candidator`,
    subjectNewCandidate: (title) => `Найден новый подходящий кандидат: ${title} — Candidator`,
    heading: "Рекомендуемые кандидаты",
    subtitlePrefix: "Следующие владельцы CV могут подойти для вашей вакансии:",
    subtitleNewPrefix: "Появилось новое резюме, подходящее под вашу вакансию:",
    topSectionTitle: "Наиболее подходящие кандидаты",
    otherSectionTitle: "Другие кандидаты",
    viewCvBtn: "Открыть CV",
    viewAllBtn: "Все кандидаты",
    candidateFallback: "Кандидат",
    footerLine: "Это автоматическое уведомление от платформы Candidator.uz.",
    strongMatchBadge: "Подходит",
  },
  en: {
    subjectForVacancy: (title) => `Top Candidate Matches for ${title} — Candidator`,
    subjectNewCandidate: (title) => `New Matching CV for ${title} — Candidator`,
    heading: "Suggested candidates",
    subtitlePrefix: "You may be interested in the following candidates for",
    subtitleNewPrefix: "A new matching candidate resume is available for",
    topSectionTitle: "Top matching candidates",
    otherSectionTitle: "Other candidates",
    viewCvBtn: "View CV",
    viewAllBtn: "View all candidates",
    candidateFallback: "Candidate",
    footerLine: "Sent automatically by Candidator.uz.",
    strongMatchBadge: "Match",
  },
};

function escHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isGenericTitle(title: string | null | undefined): boolean {
  if (!title) return true;
  const t = title.trim().toLowerCase();
  return (
    !t ||
    t === "mening rezyumem" ||
    t === "meniń rezyumem" ||
    t === "моё резюме" ||
    t === "мое резюме" ||
    t === "my resume" ||
    t === "my cv"
  );
}

function renderCandidateRowHtml(
  card: EmailCandidateCard,
  viewCvBtn: string,
): string {
  const pillBg = card.badgeTone === "green" ? "#10b981" : "#f05a12";
  const badgeHtml = card.badgeText
    ? `<span style="display:inline-block;background:${pillBg};color:#ffffff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;vertical-align:middle;margin-left:6px;">${escHtml(card.badgeText)}</span>`
    : "";
  const titleLine =
    card.roleTitle && card.roleTitle !== card.name
      ? `${escHtml(card.name)} — <span style="color:#52525b;font-weight:600;">${escHtml(card.roleTitle)}</span>`
      : escHtml(card.name);
  const metaHtml = card.metaLine
    ? `<div style="font-size:12px;color:#71717a;margin-top:3px;">${escHtml(card.metaLine)}</div>`
    : "";
  const skillsHtml =
    card.skills.length > 0
      ? `<div style="margin-top:6px;">${card.skills
          .slice(0, 4)
          .map(
            (s) =>
              `<span style="display:inline-block;background:#fff4ec;color:#c2410c;border:1px solid #fed7aa;font-size:11px;font-weight:600;padding:2px 7px;border-radius:6px;margin:0 4px 4px 0;">${escHtml(s)}</span>`,
          )
          .join("")}</div>`
      : "";

  return `
    <tr>
      <td style="padding:18px 0;border-bottom:1px solid #eceae6;vertical-align:top;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td style="padding-right:16px;vertical-align:top;">
              <div style="font-size:15px;font-weight:700;color:#18181b;line-height:1.4;">
                ${titleLine}${badgeHtml}
              </div>
              ${metaHtml}
              <div style="font-size:13px;color:#52525b;line-height:1.55;margin-top:6px;">
                ${escHtml(card.summary)}
              </div>
              ${skillsHtml}
            </td>
            <td width="118" align="right" style="vertical-align:middle;">
              <a href="${escHtml(card.viewUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#ea580c;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;padding:10px 16px;border-radius:8px;white-space:nowrap;">
                ${escHtml(viewCvBtn)}
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
}

function renderCandidateMatchesEmail(params: {
  locale: SummaryLocale;
  vacancyTitle: string;
  vacancyUrl: string;
  cards: EmailCandidateCard[];
  isNewCandidateAlert?: boolean;
}): { subject: string; text: string; html: string } {
  const c = COPY[params.locale];
  const subject = params.isNewCandidateAlert
    ? c.subjectNewCandidate(params.vacancyTitle)
    : c.subjectForVacancy(params.vacancyTitle);
  const subtitleLead = params.isNewCandidateAlert
    ? c.subtitleNewPrefix
    : c.subtitlePrefix;

  const strongCards = params.cards.filter((item) => item.isStrongMatch);
  const otherCards = params.cards.filter((item) => !item.isStrongMatch);

  const sectionsHtml = [
    strongCards.length > 0
      ? `
        <tr>
          <td style="padding:16px 0 4px 0;">
            <div style="font-size:16px;font-weight:700;color:#3f3f46;">${escHtml(c.topSectionTitle)}</div>
          </td>
        </tr>
        ${strongCards.map((card) => renderCandidateRowHtml(card, c.viewCvBtn)).join("")}
      `
      : "",
    otherCards.length > 0
      ? `
        <tr>
          <td style="padding:20px 0 4px 0;">
            <div style="font-size:16px;font-weight:700;color:#3f3f46;">${escHtml(c.otherSectionTitle)}</div>
          </td>
        </tr>
        ${otherCards.map((card) => renderCandidateRowHtml(card, c.viewCvBtn)).join("")}
      `
      : "",
  ].join("");

  const html = `<!doctype html>
<html lang="${params.locale}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f5f4f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f4f2;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e7e3dc;border-radius:14px;overflow:hidden;">
            <tr>
              <td style="background:#14110f;padding:16px 28px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="font-size:17px;font-weight:900;letter-spacing:0.06em;color:#ffffff;">
                      <span style="color:#f97316;">C</span>ANDIDATOR
                    </td>
                    <td align="right" style="font-size:12px;color:#d6d3d1;">
                      candidator.uz
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 28px 10px 28px;text-align:center;">
                <h1 style="margin:0;font-size:24px;font-weight:800;color:#18181b;line-height:1.25;">
                  ${escHtml(c.heading)}
                </h1>
                <p style="margin:10px 0 0 0;font-size:14px;color:#52525b;line-height:1.5;">
                  ${escHtml(subtitleLead)}
                  <a href="${escHtml(params.vacancyUrl)}" target="_blank" rel="noopener noreferrer" style="color:#ea580c;font-weight:700;text-decoration:none;">
                    ${escHtml(params.vacancyTitle)}
                  </a>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:6px 28px 20px 28px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  ${sectionsHtml}
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:6px 28px 28px 28px;">
                <a href="${escHtml(params.vacancyUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#18181b;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:10px;">
                  ${escHtml(c.viewAllBtn)} →
                </a>
              </td>
            </tr>
            <tr>
              <td style="background:#faf9f7;border-top:1px solid #eceae6;padding:16px 28px;text-align:center;font-size:12px;color:#71717a;">
                ${escHtml(c.footerLine)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textLines = [
    `${c.heading} — ${params.vacancyTitle}`,
    `${subtitleLead} ${params.vacancyTitle}`,
    "",
    ...params.cards.map(
      (card, i) =>
        `${i + 1}. ${card.name}${card.roleTitle && card.roleTitle !== card.name ? ` — ${card.roleTitle}` : ""}\n   ${card.summary}\n   ${c.viewCvBtn}: ${card.viewUrl}`,
    ),
    "",
    `${c.viewAllBtn}: ${params.vacancyUrl}`,
  ];

  return { subject, text: textLines.join("\n"), html };
}

async function buildEmailCardsForVacancy(
  vacancy: Vacancy,
  locale: SummaryLocale,
  options?: {
    onlyCvIds?: string[];
    allowDirectOnlyCvIds?: boolean;
    onlyUpdatedSince?: Date;
    limit?: number;
  },
): Promise<EmailCandidateCard[]> {
  const limit = options?.limit ?? 6;
  const { candidates } = await filterCandidates(vacancy);
  let filtered = candidates;

  if (options?.onlyCvIds && options.onlyCvIds.length > 0) {
    const allowed = new Set(options.onlyCvIds);
    filtered = filtered.filter((row) => allowed.has(row.id));
  }
  if (options?.onlyUpdatedSince) {
    const cutoff = options.onlyUpdatedSince.getTime();
    filtered = filtered.filter((row) => row.savedAt.getTime() >= cutoff);
  }

  const picked = filtered.slice(0, limit);
  const rowMap = new Map(picked.map((r) => [r.id, r]));
  const pickedIds =
    picked.length > 0
      ? picked.map((r) => r.id)
      : options?.allowDirectOnlyCvIds && options.onlyCvIds?.length
        ? options.onlyCvIds.slice(0, limit)
        : [];

  if (pickedIds.length === 0) return [];

  const [cvs, unlocked] = await Promise.all([
    db.cv.findMany({
      where: { id: { in: pickedIds } },
      select: {
        id: true,
        title: true,
        location: true,
        workTypes: true,
        skills: true,
        languages: true,
        data: true,
        privacy: true,
        user: {
          select: {
            fullName: true,
            city: true,
            personalityResults: {
              where: { archivedAt: null, invalidatedAt: null },
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { typeCode: true },
            },
          },
        },
      },
    }),
    isVacancyUnlocked(vacancy.companyId, vacancy.id),
  ]);

  const cvMap = new Map(cvs.map((cv) => [cv.id, cv]));
  const c = COPY[locale];
  const workLabels = WORK_TYPE_LABELS[locale];
  const cards: EmailCandidateCard[] = [];

  for (const id of pickedIds) {
    const cv = cvMap.get(id);
    const row = rowMap.get(id);
    if (!cv) continue;
    if (!row && !options?.allowDirectOnlyCvIds) continue;

    const parsed = cvDataSchema.safeParse(cv.data);
    const privacy = parsePrivacy(cv.privacy);
    const safe = parsed.success
      ? sanitizeCvData(parsed.data, { privacy, isLocked: !unlocked })
      : null;

    const fullName =
      unlocked && !privacy.hideName
        ? safe?.fullName || cv.user.fullName || c.candidateFallback
        : safe?.fullName || c.candidateFallback;

    const roleTitle = !isGenericTitle(cv.title)
      ? cv.title
      : safe?.experience[0]?.position || "";

    const typeCode = cv.user.personalityResults[0]?.typeCode ?? null;
    const typeInfo = typeCode ? PERSONALITY_TYPE_BY_CODE.get(typeCode) : null;

    const summary = buildCandidateSummary({
      data: safe,
      title: roleTitle || cv.title,
      skills: cv.skills,
      languages: cv.languages,
      personalityDescription: typeInfo?.description[locale] ?? null,
      personalityStrengths: typeInfo?.strengths[locale] ?? null,
      locale,
    });

    const isStrongMatch = row
      ? row.skillHits > 0 || row.matchedTerms.length > 0
      : true;
    const firstWorkType = cv.workTypes[0] ?? null;
    const badgeText = firstWorkType
      ? workLabels[firstWorkType]
      : isStrongMatch
        ? c.strongMatchBadge
        : null;
    const badgeTone = firstWorkType === "REMOTE" || isStrongMatch ? "green" : "orange";

    const loc =
      unlocked && !privacy.hideAddress
        ? safe?.location || cv.location || cv.user.city || null
        : null;
    const metaParts = [loc, typeInfo?.title[locale] ?? null].filter(Boolean);

    cards.push({
      cvId: cv.id,
      name: fullName,
      roleTitle,
      summary,
      badgeText,
      badgeTone,
      metaLine: metaParts.length > 0 ? metaParts.join(" · ") : null,
      skills: cv.skills.slice(0, 4),
      viewUrl: `${CANONICAL_SITE_URL}/${locale}/company/vacancies/${vacancy.id}/candidates/${cv.id}`,
      isStrongMatch,
    });
  }

  return cards;
}

/**
 * Vakansiya yaratilganda yoki qo'lda bosilganda kompaniya emailiga mos CV egalari ro'yxatini yuboradi.
 */
export async function sendVacancyMatchesEmail(
  vacancyId: string,
  options?: {
    onlyUpdatedSince?: Date;
    onlyStrongMatches?: boolean;
    limit?: number;
  },
): Promise<{ sent: boolean; count: number; reason?: string }> {
  if (!emailConfigured()) {
    return { sent: false, count: 0, reason: "EMAIL_NOT_CONFIGURED" };
  }

  const vacancy = await db.vacancy.findUnique({
    where: { id: vacancyId },
    include: {
      company: {
        select: {
          id: true,
          approval: true,
          user: {
            select: {
              id: true,
              email: true,
              locale: true,
              status: true,
            },
          },
        },
      },
    },
  });

  if (
    !vacancy ||
    vacancy.status !== "ACTIVE" ||
    vacancy.company.approval !== "APPROVED" ||
    vacancy.company.user.status !== "ACTIVE"
  ) {
    return { sent: false, count: 0, reason: "VACANCY_OR_COMPANY_NOT_ELIGIBLE" };
  }

  const locale = getLocaleKey(vacancy.company.user.locale);
  let cards = await buildEmailCardsForVacancy(vacancy, locale, {
    onlyUpdatedSince: options?.onlyUpdatedSince,
    limit: options?.limit ?? 6,
  });

  if (options?.onlyStrongMatches) {
    cards = cards.filter((c) => c.isStrongMatch);
  }

  if (cards.length === 0) {
    return { sent: false, count: 0, reason: "NO_CANDIDATES" };
  }

  const vacancyUrl = `${CANONICAL_SITE_URL}/${locale}/company/vacancies/${vacancy.id}/matches`;
  const message = renderCandidateMatchesEmail({
    locale,
    vacancyTitle: vacancy.title,
    vacancyUrl,
    cards,
  });

  await sendMail({
    to: vacancy.company.user.email,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });

  return { sent: true, count: cards.length };
}

/**
 * Yangi talaba CV saqlaganda unga mos keladigan faol vakansiya egalariga email yuboradi
 * (spam bo'lmasligi uchun bitta kompaniya + vakansiya uchun 12 soatda ko'pi bilan 1 marta).
 */
export async function notifyMatchingCompaniesForCv(cvId: string): Promise<number> {
  if (!emailConfigured()) return 0;

  const cv = await db.cv.findFirst({
    where: {
      id: cvId,
      isVisible: true,
      savedAt: { not: null },
      user: { status: "ACTIVE", role: "STUDENT" },
    },
    select: {
      id: true,
      skills: true,
      searchText: true,
    },
  });
  if (!cv) return 0;

  const now = new Date();
  const activeVacancies = await db.vacancy.findMany({
    where: {
      status: "ACTIVE",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      company: {
        approval: "APPROVED",
        user: { status: "ACTIVE" },
      },
    },
    include: {
      company: {
        select: {
          id: true,
          user: { select: { id: true, email: true, locale: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  if (activeVacancies.length === 0) return 0;

  const cvSkillSet = new Set(cv.skills.map((s) => s.trim().toLowerCase()));
  const searchLower = cv.searchText.toLowerCase();

  const matchedVacancies = activeVacancies
    .map((v) => {
      const terms = vacancyTerms(v);
      const skillHits = v.skills.filter((s) =>
        cvSkillSet.has(s.trim().toLowerCase()),
      ).length;
      const termHits = terms.filter((term) => searchLower.includes(term)).length;
      return { vacancy: v, score: skillHits * 3 + termHits };
    })
    .filter((entry) => entry.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  if (matchedVacancies.length === 0) return 0;

  const twelveHoursAgo = new Date(now.getTime() - 12 * 60 * 60 * 1000);
  let sentCount = 0;

  for (const { vacancy } of matchedVacancies) {
    const companyUser = vacancy.company.user;
    const recentNotif = await db.notification.findFirst({
      where: {
        userId: companyUser.id,
        link: `/company/vacancies/${vacancy.id}/matches`,
        createdAt: { gte: twelveHoursAgo },
      },
      select: { id: true },
    });
    if (recentNotif) continue;

    const locale = getLocaleKey(companyUser.locale);
    const cards = await buildEmailCardsForVacancy(vacancy, locale, {
      onlyCvIds: [cv.id],
      limit: 1,
    });
    if (cards.length === 0) continue;

    const vacancyUrl = `${CANONICAL_SITE_URL}/${locale}/company/vacancies/${vacancy.id}/matches`;
    const message = renderCandidateMatchesEmail({
      locale,
      vacancyTitle: vacancy.title,
      vacancyUrl,
      cards,
      isNewCandidateAlert: true,
    });

    try {
      await sendMail({
        to: companyUser.email,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
      await db.notification.create({
        data: {
          userId: companyUser.id,
          title: message.subject,
          body: cards[0].summary.slice(0, 240),
          link: `/company/vacancies/${vacancy.id}/matches`,
        },
      });
      sentCount++;
    } catch (err) {
      console.error("Failed to send new CV match email:", err);
    }
  }

  return sentCount;
}

/**
 * Kunlik cron uchun: oxirgi 24 soat ichida yangi/yangilangan CV lar chiqqan faol vakansiyalarga
 * Hubstaff uslubidagi kunlik xat yuboradi.
 */
export async function sendDailyCandidateMatchDigests(): Promise<number> {
  if (!emailConfigured()) return 0;

  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const recentCvCount = await db.cv.count({
    where: {
      isVisible: true,
      savedAt: { gte: oneDayAgo },
      user: { status: "ACTIVE", role: "STUDENT" },
    },
  });
  if (recentCvCount === 0) return 0;

  const activeVacancies = await db.vacancy.findMany({
    where: {
      status: "ACTIVE",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      company: {
        approval: "APPROVED",
        user: { status: "ACTIVE" },
      },
    },
    select: { id: true, company: { select: { userId: true } } },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  let sentCount = 0;
  for (const v of activeVacancies) {
    try {
      const result = await sendVacancyMatchesEmail(v.id, {
        onlyUpdatedSince: oneDayAgo,
        onlyStrongMatches: true,
        limit: 6,
      });
      if (result.sent) sentCount++;
    } catch (err) {
      console.error("Daily candidate digest email failed:", err);
    }
  }

  return sentCount;
}

export async function sendLatestVacancyMatchesOnCompanyApproval(
  companyId: string,
): Promise<number> {
  if (!emailConfigured()) return 0;
  const vacancies = await db.vacancy.findMany({
    where: {
      companyId,
      status: "ACTIVE",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    select: { id: true },
    orderBy: { createdAt: "desc" },
    take: 2,
  });
  let sentCount = 0;
  for (const v of vacancies) {
    try {
      const res = await sendVacancyMatchesEmail(v.id, { limit: 6 });
      if (res.sent) sentCount++;
    } catch (err) {
      console.error("Approval vacancy matches email failed:", err);
    }
  }
  return sentCount;
}

/**
 * Talaba vakansiyaga ariza (CV) yuborganda kompaniya emailiga darhol xabar yuboradi.
 */
export async function sendApplicationEmailToCompany(
  vacancyId: string,
  cvId: string,
): Promise<boolean> {
  if (!emailConfigured()) return false;

  const vacancy = await db.vacancy.findUnique({
    where: { id: vacancyId },
    include: {
      company: {
        select: {
          id: true,
          approval: true,
          user: {
            select: { id: true, email: true, locale: true, status: true },
          },
        },
      },
    },
  });

  if (
    !vacancy ||
    vacancy.company.approval !== "APPROVED" ||
    vacancy.company.user.status !== "ACTIVE"
  ) {
    return false;
  }

  const locale = getLocaleKey(vacancy.company.user.locale);
  const cards = await buildEmailCardsForVacancy(vacancy, locale, {
    onlyCvIds: [cvId],
    allowDirectOnlyCvIds: true,
    limit: 1,
  });
  if (cards.length === 0) return false;

  const vacancyUrl = `${CANONICAL_SITE_URL}/${locale}/company/vacancies/${vacancy.id}/matches?tab=applications`;
  const message = renderCandidateMatchesEmail({
    locale,
    vacancyTitle: vacancy.title,
    vacancyUrl,
    cards: cards.map((card) => ({ ...card, isStrongMatch: true })),
    isNewCandidateAlert: true,
  });

  await sendMail({
    to: vacancy.company.user.email,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
  return true;
}

/**
 * Vakansiya tahrirlanganda (6 soat ichida 1 marta) yangilangan mos CV larni avtomatik yuboradi.
 */
export async function sendVacancyUpdatedMatchesEmail(
  vacancyId: string,
  companyUserId: string,
): Promise<boolean> {
  if (!emailConfigured()) return false;
  const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);
  const recent = await db.notification.findFirst({
    where: {
      userId: companyUserId,
      link: `/company/vacancies/${vacancyId}/matches`,
      createdAt: { gte: sixHoursAgo },
    },
    select: { id: true },
  });
  if (recent) return false;

  const res = await sendVacancyMatchesEmail(vacancyId, { limit: 6 });
  if (res.sent) {
    await db.notification
      .create({
        data: {
          userId: companyUserId,
          title: `Vacancy match digest (${res.count})`,
          body: `Sent ${res.count} matching candidates to email.`,
          link: `/company/vacancies/${vacancyId}/matches`,
        },
      })
      .catch(() => undefined);
  }
  return res.sent;
}
