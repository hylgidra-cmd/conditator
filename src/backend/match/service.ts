import { createHash } from "node:crypto";
import type {
  CandidateStageType,
  Company,
  Lang,
  MatchDecision,
  Vacancy,
} from "@prisma/client";
import {
  MATCH_BATCH_SIZE,
  MATCH_PROMPT_VERSION,
  scoreBatch,
} from "@/backend/ai/match";
import { modelFor } from "@/backend/ai/provider";
import { AiError } from "@/backend/ai/run";
import { companyAccess } from "@/backend/company/access";
import { parsePrivacy, sanitizeCvData } from "@/backend/cv/privacy";
import { cvDataSchema } from "@/backend/cv/schema";
import { buildCandidateSummary, type SummaryLocale } from "@/backend/cv/summary";
import { db } from "@/backend/db";
import { isVacancyUnlocked } from "@/backend/payment/service";
import {
  type CandidateRow,
  type CandidateReadinessFilter,
  type FilterStats,
  filterCandidates,
} from "./candidates";

/** Sahifada ko'rsatiladigan eng yaxshi nomzodlar soni. */
export const MATCH_SHOW = 10;

export type MatchNotice =
  "AI_LIMIT_REACHED" | "AI_UNAVAILABLE" | "NO_SUBSCRIPTION";

export type MatchItem = {
  cvId: string;
  /** Nomzod ismi (maxfiylik/obunaga qarab). */
  fullName?: string | null;
  /** CV sarlavhasi / kasbi. */
  cvTitle?: string | null;
  /** Nomzod haqida qisqacha ma'lumot (summary). */
  summary?: string | null;
  /** Qisqa ta'lim qatori (masalan: "QDU — Axborot texnologiyalari"). */
  educationLine?: string | null;
  /** Qisqa tajriba qatori (masalan: "Frontend dasturchi · Tech Corp"). */
  experienceLine?: string | null;
  score: number;
  baseScore: number;
  likeBonus: number;
  likesCount: number;
  likedByCompany: boolean;
  isLocked: boolean;
  /** AI izohi (AI rejimida). */
  reason: string | null;
  /** Mos kelgan kalit so'zlar (zaxira qidiruv rejimida). */
  matchedTerms: string[] | null;
  skills: string[];
  location: string | null;
  skillMatchCount?: number | null;
  /** Kompaniya qarori: "Tanlandi" / "Mos emas". */
  decision: MatchDecision;
  stage?: CandidateStageType;
  personality?: {
    typeName: string;
    groupName: string;
    group: string;
    description?: string;
    strengths?: string;
    mindPct: number;
    energyPct: number;
    naturePct: number;
    tacticsPct: number;
    identityPct: number;
    personalityMatchPct: number | null;
    isPersonalityMatch: boolean;
  } | null;
};

export type MatchOutcome = {
  /** ai = bazadagi AI natijalari; fallback = kalit so'z qidiruvi (saqlanmaydi). */
  mode: "ai" | "fallback";
  notice: MatchNotice | null;
  results: MatchItem[];
  stats: FilterStats;
  /** AI ga yuboriladigan (≤ 30) nomzodlar. */
  considered: number;
  /** Ulardan AI natijasi yo'q yoki eskirganlar (yangi/o'zgargan CV yoki talab). */
  pending: number;
  isVacancyUnlocked: boolean;
};

/**
 * Kesh kaliti: talab versiyasi + CV versiyasi (+ prompt, model va izoh tili).
 * Bittasi o'zgarsa, faqat shu juftlik uchun AI qayta chaqiriladi.
 */
export function matchHash(
  vacancy: Pick<Vacancy, "id" | "updatedAt">,
  cv: { id: string; savedAt: Date },
  locale: Lang,
): string {
  return createHash("sha256")
    .update(
      [
        MATCH_PROMPT_VERSION,
        modelFor("MATCH"),
        locale,
        `${vacancy.id}:${vacancy.updatedAt.toISOString()}`,
        `${cv.id}:${cv.savedAt.toISOString()}`,
      ].join("|"),
    )
    .digest("hex");
}

type CandidateProfileMeta = {
  fullName: string | null;
  cvTitle: string | null;
  summary: string | null;
  educationLine: string | null;
  experienceLine: string | null;
};

function toSummaryLocale(locale: Lang): SummaryLocale {
  return locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
}

function isGenericCvTitle(title: string | null | undefined): boolean {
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

function displayInfo(
  row: CandidateRow,
  isLocked: boolean,
  profile?: CandidateProfileMeta,
) {
  return {
    fullName: profile?.fullName ?? null,
    cvTitle: profile?.cvTitle ?? null,
    summary: profile?.summary ?? null,
    educationLine: profile?.educationLine ?? null,
    experienceLine: profile?.experienceLine ?? null,
    skills: row.skills.slice(0, 12),
    location: isLocked || row.hideAddress ? null : row.location,
  };
}

/** Zaxira: PostgreSQL da hisoblangan kalit so'z mosligi bo'yicha tartib. AI chaqirilmaydi. */
function keywordResults(
  candidates: CandidateRow[],
  terms: string[],
  decisions: Map<string, MatchDecision>,
  likesMap: Map<string, { count: number; byThisCompany: boolean }>,
  stagesMap: Map<string, CandidateStageType>,
  skillMatchMap: Map<string, number>,
  profilesMap: Map<string, CandidateProfileMeta>,
  isUnlocked: boolean,
): MatchItem[] {
  const scored = candidates
    .map((row, order) => {
      const baseScore = terms.length
        ? Math.round((100 * row.matchedTerms.length) / terms.length)
        : 0;
      const likeInfo = likesMap.get(row.id) ?? {
        count: 0,
        byThisCompany: false,
      };
      const likeBonus = Math.min(10, likeInfo.count);
      const finalScore = Math.min(100, baseScore + likeBonus);
      const isLocked = !isUnlocked;

      return {
        order,
        item: {
          cvId: row.id,
          score: finalScore,
          baseScore,
          likeBonus,
          likesCount: likeInfo.count,
          likedByCompany: likeInfo.byThisCompany,
          isLocked,
          reason: null,
          matchedTerms: row.matchedTerms,
          decision: decisions.get(row.id) ?? ("NONE" as const),
          stage: stagesMap.get(row.id),
          skillMatchCount: skillMatchMap.get(row.id) ?? null,
          ...displayInfo(row, isLocked, profilesMap.get(row.id)),
        },
      };
    })
    .filter(({ item }) => terms.length === 0 || item.baseScore > 0)
    .sort((a, b) => b.item.score - a.item.score || a.order - b.order);

  const strong = scored.filter(({ item }) => item.score >= 50);
  const picked =
    strong.length >= MATCH_SHOW ? strong.slice(0, MATCH_SHOW) : scored.slice(0, MATCH_SHOW);
  return picked.map(({ item }) => item);
}

async function loadState(
  vacancy: Vacancy,
  locale: Lang,
  filters: CandidateReadinessFilter = {},
) {
  const { candidates, stats, terms } = await filterCandidates(vacancy, filters);
  const hashes = new Map(
    candidates.map((row) => [row.id, matchHash(vacancy, row, locale)]),
  );
  const candidateIds = candidates.map((row) => row.id);
  const [stored, likesData, stagesData, skillMatchesData, cvProfilesData, unlocked] =
    await Promise.all([
      db.match.findMany({
        where: {
          vacancyId: vacancy.id,
          cvId: { in: candidateIds },
        },
      }),
      db.candidateLike.findMany({
        where: { cvId: { in: candidateIds } },
        select: { cvId: true, companyId: true },
      }),
      db.candidateStage.findMany({
        where: {
          vacancyId: vacancy.id,
          cvId: { in: candidateIds },
        },
      }),
      db.cvSkillMatch.findMany({
        where: {
          cvId: { in: candidateIds },
          ...(vacancy.professionId ? { professionId: vacancy.professionId } : {}),
        },
        orderBy: { matchedCount: "desc" },
        select: { cvId: true, matchedCount: true },
      }),
      candidateIds.length > 0
        ? db.cv.findMany({
            where: { id: { in: candidateIds } },
            select: {
              id: true,
              title: true,
              skills: true,
              languages: true,
              data: true,
              privacy: true,
              user: { select: { fullName: true, educationSummary: true } },
            },
          })
        : Promise.resolve([]),
      isVacancyUnlocked(vacancy.companyId, vacancy.id),
    ]);

  const summaryLocale = toSummaryLocale(locale);
  const profilesMap = new Map<string, CandidateProfileMeta>();
  for (const cv of cvProfilesData) {
    const parsed = cvDataSchema.safeParse(cv.data);
    const privacy = parsePrivacy(cv.privacy);
    const safe = parsed.success
      ? sanitizeCvData(parsed.data, { privacy, isLocked: !unlocked })
      : null;

    const fullName =
      unlocked && !privacy.hideName
        ? safe?.fullName || cv.user.fullName || null
        : safe?.fullName || null;

    const cvTitle = !isGenericCvTitle(cv.title)
      ? cv.title
      : safe?.experience[0]?.position || null;

    const firstEdu = safe?.education[0];
    const educationLine = firstEdu?.institution
      ? [firstEdu.institution, firstEdu.field || firstEdu.degree]
          .filter(Boolean)
          .join(" — ")
      : cv.user.educationSummary || null;

    const firstExp = safe?.experience[0];
    const experienceLine =
      firstExp?.position || firstExp?.organization
        ? [firstExp.position, firstExp.organization].filter(Boolean).join(" · ")
        : null;

    const summary = buildCandidateSummary({
      data: safe,
      title: cvTitle ?? cv.title,
      skills: cv.skills,
      languages: cv.languages,
      locale: summaryLocale,
    });

    profilesMap.set(cv.id, {
      fullName,
      cvTitle,
      summary,
      educationLine,
      experienceLine,
    });
  }

  const skillMatchMap = new Map<string, number>();
  for (const sm of skillMatchesData) {
    if (!skillMatchMap.has(sm.cvId)) {
      skillMatchMap.set(sm.cvId, sm.matchedCount);
    }
  }

  const likesMap = new Map<string, { count: number; byThisCompany: boolean }>();
  for (const like of likesData) {
    const cur = likesMap.get(like.cvId) ?? { count: 0, byThisCompany: false };
    cur.count += 1;
    if (like.companyId === vacancy.companyId) {
      cur.byThisCompany = true;
    }
    likesMap.set(like.cvId, cur);
  }

  const stagesMap = new Map<string, CandidateStageType>(
    stagesData.map((s) => [s.cvId, s.stage]),
  );

  const valid = stored.filter((match) => hashes.get(match.cvId) === match.hash);
  const validIds = new Set(valid.map((match) => match.cvId));
  return {
    candidates,
    stats,
    terms,
    hashes,
    valid,
    decisions: new Map(stored.map((match) => [match.cvId, match.decision])),
    likesMap,
    stagesMap,
    skillMatchMap,
    profilesMap,
    isVacancyUnlocked: unlocked,
    stale: candidates.filter((row) => !validIds.has(row.id)),
  };
}

type State = Awaited<ReturnType<typeof loadState>>;

function aiOutcome(state: State): MatchOutcome {
  const rows = new Map(state.candidates.map((row) => [row.id, row]));
  const scored = state.valid
    .map((match) => {
      const row = rows.get(match.cvId);
      if (!row) return null;
      const baseScore = match.score;
      const likeInfo = state.likesMap.get(match.cvId) ?? {
        count: 0,
        byThisCompany: false,
      };
      const likeBonus = Math.min(10, likeInfo.count);
      const finalScore = Math.min(100, baseScore + likeBonus);
      const isLocked = !state.isVacancyUnlocked;

      return {
        cvId: match.cvId,
        score: finalScore,
        baseScore,
        likeBonus,
        likesCount: likeInfo.count,
        likedByCompany: likeInfo.byThisCompany,
        isLocked,
        reason: match.reason,
        matchedTerms: null,
        decision: match.decision,
        stage: state.stagesMap.get(match.cvId),
        skillMatchCount: state.skillMatchMap.get(match.cvId) ?? null,
        ...displayInfo(row, isLocked, state.profilesMap.get(match.cvId)),
      };
    })
    .filter(
      (item): item is NonNullable<typeof item> =>
        item !== null && item.baseScore >= 20,
    )
    .sort((a, b) => b.score - a.score || a.cvId.localeCompare(b.cvId));

  const strong = scored.filter((item) => item.score >= 50);
  const results =
    strong.length >= MATCH_SHOW ? strong.slice(0, MATCH_SHOW) : scored.slice(0, MATCH_SHOW);

  return {
    mode: "ai",
    notice: null,
    results,
    stats: state.stats,
    considered: state.candidates.length,
    pending: state.stale.length,
    isVacancyUnlocked: state.isVacancyUnlocked,
  };
}

function fallbackOutcome(
  state: State,
  notice: MatchNotice | null,
): MatchOutcome {
  return {
    mode: "fallback",
    notice,
    results: keywordResults(
      state.candidates,
      state.terms,
      state.decisions,
      state.likesMap,
      state.stagesMap,
      state.skillMatchMap,
      state.profilesMap,
      state.isVacancyUnlocked,
    ),
    stats: state.stats,
    considered: state.candidates.length,
    pending: state.stale.length,
    isVacancyUnlocked: state.isVacancyUnlocked,
  };
}

/** Sahifa ochilganda: AI natijalari bo'lsa ularni, hali ishga tushirilmagan bo'lsa mavjud CV larni darhol ko'rsatadi. */
export async function getMatchResults(
  company: Company,
  vacancy: Vacancy,
  locale: Lang,
  filters: CandidateReadinessFilter = {},
): Promise<MatchOutcome> {
  const state = await loadState(vacancy, locale, filters);
  if (!companyAccess(company).canRunMatching)
    return fallbackOutcome(state, "NO_SUBSCRIPTION");
  if (state.valid.length === 0 && state.candidates.length > 0)
    return fallbackOutcome(state, null);
  return aiOutcome(state);
}

async function scoreStale(
  state: State,
  vacancy: Vacancy,
  locale: Lang,
  userId: string,
) {
  const cvs = await db.cv.findMany({
    where: { id: { in: state.stale.map((row) => row.id) } },
    select: { id: true, data: true },
  });
  const byId = new Map(cvs.map((cv) => [cv.id, cv]));
  // SQL tartibi saqlanadi: eng mos nomzodlar birinchi guruhlarda.
  const prepared = state.stale.flatMap((row) => {
    const cv = byId.get(row.id);
    const data = cvDataSchema.safeParse(cv?.data);
    if (!cv || !data.success) return [];
    return [{ cvId: cv.id, data: data.data, names: [data.data.fullName] }];
  });

  const batches: (typeof prepared)[] = [];
  for (let i = 0; i < prepared.length; i += MATCH_BATCH_SIZE)
    batches.push(prepared.slice(i, i + MATCH_BATCH_SIZE));

  const settled = await Promise.allSettled(
    batches.map(async (candidates) => {
      const scores = await scoreBatch({ vacancy, candidates, locale, userId });
      // Muvaffaqiyatli guruh darhol saqlanadi: boshqa guruh xato bersa ham qayta to'lanmaydi.
      await db.$transaction(
        scores.map((score) => {
          const hash = state.hashes.get(score.cvId)!;
          const values = { score: score.score, reason: score.reason, hash };
          return db.match.upsert({
            where: {
              vacancyId_cvId: { vacancyId: vacancy.id, cvId: score.cvId },
            },
            create: { vacancyId: vacancy.id, cvId: score.cvId, ...values },
            // Kompaniya qarori (decision) o'zgarmaydi.
            update: values,
          });
        }),
      );
    }),
  );

  const errors = settled.flatMap((result) =>
    result.status === "rejected" ? [result.reason] : [],
  );
  if (errors.length === 0) return null;
  for (const error of errors) if (!(error instanceof AiError)) throw error;
  return errors.some((error) => error.code === "AI_LIMIT_REACHED")
    ? ("AI_LIMIT_REACHED" as const)
    : ("AI_UNAVAILABLE" as const);
}

// Bir talab uchun bir vaqtda faqat bitta saralash. Ketma-ket bosilsa, ikkinchisi birinchisining natijasini kutadi.
// Eslatma: bitta server jarayoni ichida ishlaydi (MVP: bitta konteyner).
const running = new Map<string, Promise<MatchOutcome>>();

export function isMatchingRunning(vacancyId: string): boolean {
  return [...running.keys()].some((key) => key.startsWith(`${vacancyId}:`));
}

/**
 * "Saralash" / "Yangilash": faqat AI natijasi yo'q yoki eskirgan nomzodlar uchun AI chaqiriladi.
 * AI xato bersa yoki limit tugasa — xatosiz kalit so'z qidiruviga o'tadi (notice bilan).
 */
export function runMatching(params: {
  company: Company;
  vacancy: Vacancy;
  locale: Lang;
  userId: string;
  filters?: CandidateReadinessFilter;
}): Promise<MatchOutcome> {
  const key = `${params.vacancy.id}:${JSON.stringify(params.filters ?? {})}`;
  const existing = running.get(key);
  if (existing) return existing;

  const task = (async () => {
    const { company, vacancy, locale, userId, filters } = params;
    const state = await loadState(vacancy, locale, filters);
    if (!companyAccess(company).canRunMatching)
      return fallbackOutcome(state, "NO_SUBSCRIPTION");
    if (state.stale.length === 0) return aiOutcome(state);

    const failure = await scoreStale(state, vacancy, locale, userId);
    const after = await loadState(vacancy, locale, filters);
    return failure ? fallbackOutcome(after, failure) : aiOutcome(after);
  })().finally(() => running.delete(key));

  running.set(key, task);
  return task;
}
