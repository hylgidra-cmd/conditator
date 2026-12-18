import type { SkillTestLevel, WorkType } from "@prisma/client";
import { parsePrivacy, sanitizeCvData } from "@/backend/cv/privacy";
import { cvDataSchema } from "@/backend/cv/schema";
import { db } from "@/backend/db";
import { locationMatches } from "@/backend/match/normalize";
import { isVacancyUnlocked } from "@/backend/payment/service";
import {
  matchSkillToTestKey,
  type SkillTestLocale,
} from "@/backend/skill-tests/catalog";
import {
  getUsersSkillTestsMap,
  type SkillTestBadge,
} from "@/backend/skill-tests/service";

export type VacancyFitSource = {
  id: string;
  title: string;
  skills: string[];
  location: string | null;
  workType: WorkType | null;
  professionId?: string | null;
  candidatesNeeded?: number | null;
  minMatchPct?: number | null;
};

export type CvFitSource = {
  id: string;
  userId: string;
  title: string;
  skills: string[];
  searchText: string;
  location: string | null;
  workTypes: WorkType[];
};

export type VacancyCvFitResult = {
  matchScore: number; // 0..100
  skillsMatched: number;
  skillsTotal: number;
  matchedSkills: string[];
  missingSkills: string[];
};

function normToken(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[‘’ʻʼ`´]/g, "'")
    .trim();
}

function skillPresentInCv(skill: string, cv: CvFitSource): boolean {
  const target = normToken(skill);
  if (!target) return false;

  for (const s of cv.skills) {
    const ns = normToken(s);
    if (!ns) continue;
    if (ns === target || ns.includes(target) || target.includes(ns)) {
      return true;
    }
  }

  const hay = normToken(cv.searchText || "");
  if (hay && target.length >= 2 && hay.includes(target)) {
    return true;
  }

  // Test kaliti orqali sinonim tekshiruvi (masalan MS Excel <-> Excel)
  const testKey = matchSkillToTestKey(skill);
  if (testKey) {
    for (const s of cv.skills) {
      if (matchSkillToTestKey(s) === testKey) return true;
    }
  }

  return false;
}

/**
 * Yagona deterministik moslik formulasi (TZ-4 1- va 3-bandlar).
 * HR ham, talaba ham aynan bitta vakansiya + CV juftligi uchun 100% bir xil % ni ko'radi.
 */
export function computeVacancyCvFit(
  vacancy: VacancyFitSource,
  cv: CvFitSource,
  verifiedSkillKeys?: Set<string>,
): VacancyCvFitResult {
  const uniqueSkills: string[] = [];
  const seen = new Set<string>();
  for (const raw of vacancy.skills) {
    const clean = raw.trim();
    const key = normToken(clean);
    if (clean && !seen.has(key)) {
      seen.add(key);
      uniqueSkills.push(clean);
    }
  }

  // Agar vakansiyada ko'nikmalar ko'rsatilmagan bo'lsa, sarlavhadagi muhim so'zlardan foydalanamiz
  const effectiveSkills =
    uniqueSkills.length > 0
      ? uniqueSkills
      : vacancy.title
          .split(/[^\p{L}\p{N}+#.]+/u)
          .map((w) => w.trim())
          .filter((w) => w.length >= 3)
          .slice(0, 6);

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const sk of effectiveSkills) {
    if (skillPresentInCv(sk, cv)) {
      matchedSkills.push(sk);
    } else {
      missingSkills.push(sk);
    }
  }

  const skillsTotal = effectiveSkills.length;
  const skillsMatched = matchedSkills.length;

  if (skillsTotal === 0) {
    return {
      matchScore: 0,
      skillsMatched: 0,
      skillsTotal: 0,
      matchedSkills: [],
      missingSkills: [],
    };
  }

  if (skillsMatched === 0) {
    return {
      matchScore: 0,
      skillsMatched: 0,
      skillsTotal,
      matchedSkills: [],
      missingSkills,
    };
  }

  // Asosiy ko'nikma ulushi: 0..85 ball
  const skillRatio = skillsMatched / skillsTotal;
  let score = Math.round(skillRatio * 85);

  // Joylashuv va ish turi mosligi: +10 ball
  const locOk =
    !vacancy.location?.trim() ||
    vacancy.workType === "REMOTE" ||
    !cv.location?.trim() ||
    locationMatches(vacancy.location, cv.location);
  const workTypeOk =
    !vacancy.workType ||
    cv.workTypes.length === 0 ||
    cv.workTypes.includes(vacancy.workType);

  if (locOk) score += 5;
  if (workTypeOk) score += 5;

  // Test bilan tasdiqlangan ko'nikmalar uchun bonus: +5 ballgacha
  if (verifiedSkillKeys && verifiedSkillKeys.size > 0) {
    const verifiedMatched = matchedSkills.filter((sk) => {
      const k = matchSkillToTestKey(sk);
      return Boolean(k && verifiedSkillKeys.has(k));
    }).length;
    if (verifiedMatched > 0) {
      score += Math.min(5, verifiedMatched * 3);
    }
  }

  return {
    matchScore: Math.max(0, Math.min(100, score)),
    skillsMatched,
    skillsTotal,
    matchedSkills,
    missingSkills,
  };
}

export type RankedVacancyCandidate = {
  cvId: string;
  userId: string;
  fullName: string;
  initials: string;
  educationLine: string | null;
  location: string | null;
  matchScore: number;
  skillsMatched: number;
  skillsTotal: number;
  matchedSkills: string[];
  missingSkills: string[];
  skillTests: SkillTestBadge[];
  isLocked: boolean;
  savedAt: string;
};

export type VacancyFieldStats = {
  field: string;
  total: number;
  buckets: {
    "80-100": number;
    "50-79": number;
    "0-49": number;
  };
};

function makeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || "CV").toUpperCase();
}

const LEVEL_RANK: Record<SkillTestLevel, number> = {
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
};

/**
 * HR uchun vakansiyaga eng mos nomzodlar ro'yxati (TZ-4 1-band):
 * - Faqat matchScore >= minScore (standart 50)
 * - matchScore bo'yicha kamayish tartibida
 * - Ko'pi bilan limit ta (standart vacancy.candidatesNeeded ?? 5)
 * - Har bir nomzod uchun yagona matchScore, skillsMatched/skillsTotal va test belgilari.
 */
export async function getVacancyRankedCandidates(
  vacancy: VacancyFitSource & { companyId: string },
  options?: {
    limit?: number;
    minScore?: number;
    minTestLevel?: SkillTestLevel | null;
    locale?: SkillTestLocale;
  },
): Promise<{
  candidates: RankedVacancyCandidate[];
  stats: VacancyFieldStats;
}> {
  const locale = options?.locale ?? "uz";
  const limit = Math.max(
    1,
    Math.min(50, options?.limit ?? vacancy.candidatesNeeded ?? 5),
  );
  const minScore = Math.max(
    0,
    Math.min(100, options?.minScore ?? vacancy.minMatchPct ?? 50),
  );

  const [cvs, unlocked, profession] = await Promise.all([
    db.cv.findMany({
      where: {
        isVisible: true,
        savedAt: { not: null },
        user: { status: "ACTIVE", role: "STUDENT" },
      },
      orderBy: { savedAt: "desc" },
      take: 500,
      select: {
        id: true,
        userId: true,
        title: true,
        skills: true,
        searchText: true,
        location: true,
        workTypes: true,
        data: true,
        privacy: true,
        savedAt: true,
        user: {
          select: {
            fullName: true,
            educationSummary: true,
            city: true,
          },
        },
      },
    }),
    isVacancyUnlocked(vacancy.companyId, vacancy.id),
    vacancy.professionId
      ? db.profession.findUnique({
          where: { id: vacancy.professionId },
          select: { nameUz: true, nameKk: true, nameRu: true, nameEn: true },
        })
      : Promise.resolve(null),
  ]);

  const userIds = [...new Set(cvs.map((c) => c.userId))];
  const testsMap = await getUsersSkillTestsMap(userIds, locale);

  let bucket80 = 0;
  let bucket50 = 0;
  let bucket0 = 0;

  const scored: RankedVacancyCandidate[] = [];

  for (const cv of cvs) {
    const userTests = testsMap.get(cv.userId) ?? [];
    const verifiedKeys = new Set(userTests.map((t) => t.skillKey));
    const fit = computeVacancyCvFit(vacancy, cv, verifiedKeys);

    if (fit.matchScore >= 80) bucket80 += 1;
    else if (fit.matchScore >= 50) bucket50 += 1;
    else bucket0 += 1;

    if (fit.matchScore < minScore) continue;

    if (options?.minTestLevel) {
      const reqRank = LEVEL_RANK[options.minTestLevel];
      const hasEnoughTest = userTests.some(
        (t) => LEVEL_RANK[t.level] >= reqRank,
      );
      if (!hasEnoughTest) continue;
    }

    const parsed = cvDataSchema.safeParse(cv.data);
    const privacy = parsePrivacy(cv.privacy);
    const safe = parsed.success
      ? sanitizeCvData(parsed.data, { privacy, isLocked: !unlocked })
      : null;

    const fullName =
      unlocked && !privacy.hideName
        ? safe?.fullName || cv.user.fullName || cv.title
        : safe?.fullName || cv.title;

    const firstEdu = safe?.education[0];
    const educationLine = firstEdu?.institution
      ? firstEdu.institution
      : cv.user.educationSummary || null;

    scored.push({
      cvId: cv.id,
      userId: cv.userId,
      fullName,
      initials: makeInitials(fullName),
      educationLine,
      location:
        unlocked && !privacy.hideAddress
          ? safe?.location || cv.location || cv.user.city || null
          : null,
      matchScore: fit.matchScore,
      skillsMatched: fit.skillsMatched,
      skillsTotal: fit.skillsTotal,
      matchedSkills: fit.matchedSkills,
      missingSkills: fit.missingSkills,
      skillTests: userTests,
      isLocked: !unlocked,
      savedAt: (cv.savedAt ?? new Date()).toISOString(),
    });
  }

  scored.sort(
    (a, b) =>
      b.matchScore - a.matchScore ||
      b.skillsMatched - a.skillsMatched ||
      b.skillTests.length - a.skillTests.length,
  );

  const fieldName = profession
    ? locale === "kk"
      ? profession.nameKk
      : locale === "ru"
        ? profession.nameRu
        : locale === "en"
          ? profession.nameEn
          : profession.nameUz
    : vacancy.title;

  return {
    candidates: scored.slice(0, limit),
    stats: {
      field: fieldName,
      total: cvs.length,
      buckets: {
        "80-100": bucket80,
        "50-79": bucket50,
        "0-49": bucket0,
      },
    },
  };
}
