import { Prisma, type Lang, type Vacancy, type WorkType } from "@prisma/client";
import { db } from "@/backend/db";
import { canonicalLanguage, foldText, locationMatches } from "./normalize";

/** AI ga yuboriladigan nomzodlarning eng ko'p soni. */
export const MAX_CANDIDATES = 30;
/** SQL dan olinadigan qatorlar chegarasi (oldindan tartiblangan). Til va joylashuv filtri shundan keyin. */
const SQL_ROW_CAP = 3000;

export type CandidateReadinessFilter = {
  professionId?: string;
  personalityGroup?: string;
  typeCode?: string;
  language?: string;
  languageBand?: string;
  experienceBand?: string;
};
const MAX_TERMS = 40;

// Kalit so'z sifatida olinmaydigan umumiy so'zlar (4 til).
const STOP_WORDS = new Set(
  [
    "kerak",
    "talab",
    "talablar",
    "ishga",
    "bilan",
    "uchun",
    "yoki",
    "hamda",
    "kamida",
    "yaxshi",
    "bilish",
    "biladigan",
    "tajriba",
    "tajribali",
    "lavozim",
    "kompaniya",
    "biz",
    "bizga",
    "bizge",
    "nuzhen",
    "nuzhna",
    "trebuetsya",
    "opyt",
    "znanie",
    "raboty",
    "rabota",
    "kompaniya",
    "need",
    "needed",
    "with",
    "from",
    "that",
    "this",
    "have",
    "will",
    "years",
    "year",
    "experience",
    "knowledge",
    "work",
    "required",
    "looking",
  ].map(foldText),
);

/** Talabdan kalit so'zlar: ko'nikmalar (butunligicha), sarlavha va erkin matndagi so'zlar. */
export function vacancyTerms(
  vacancy: Pick<Vacancy, "title" | "rawText" | "skills">,
): string[] {
  const skills = vacancy.skills
    .map((skill) => skill.trim().toLowerCase())
    .filter(Boolean);
  const words = `${vacancy.title} ${vacancy.rawText ?? ""}`
    .toLowerCase()
    .split(/[^\p{L}\p{N}+#.]+/u)
    .map((word) => word.replace(/^\.+|\.+$/g, ""))
    .filter(
      (word) => Array.from(word).length >= 3 && !STOP_WORDS.has(foldText(word)),
    );
  return [...new Set([...skills, ...words])].slice(0, MAX_TERMS);
}

export type CandidateRow = {
  id: string;
  language: Lang;
  skills: string[];
  languages: string[];
  location: string | null;
  hideAddress: boolean;
  savedAt: Date;
  /** Talab ko'nikmalaridan CV ko'nikmalarida aynan borlari. */
  skillHits: number;
  /** CV qidiruv matnida uchragan kalit so'zlar. */
  matchedTerms: string[];
};

export type FilterStats = {
  /** Ochiq va saqlangan CV lar soni (faol talabalar). */
  visible: number;
  droppedWorkType: number;
  droppedLanguage: number;
  droppedLocation: number;
  /** Barcha filtrlardan o'tganlar. */
  passed: number;
};

/** CV tili uning o'zida yozilgan tilni bildiradi: rus tilida yozilgan CV egasi rus tilini biladi. */
const CV_LANG_CODE: Record<Lang, string> = {
  kk: "kaa",
  uz: "uz",
  ru: "ru",
  en: "en",
};

export function languagesMatch(
  required: string[],
  cv: Pick<CandidateRow, "languages" | "language">,
): boolean {
  if (required.length === 0) return true;
  const have = new Set(cv.languages.map(canonicalLanguage));
  have.add(CV_LANG_CODE[cv.language]);
  return required.every((name) => have.has(canonicalLanguage(name)));
}

/**
 * Joylashuv: talabda joy ko'rsatilmagan yoki ish turi masofaviy bo'lsa tekshirilmaydi.
 * CV da joylashuv yozilmagan bo'lsa, nomzod chiqarib tashlanmaydi (noma'lum ≠ mos emas); AI buni hisobga oladi.
 */
export function locationPasses(
  vacancy: Pick<Vacancy, "location" | "workType">,
  cvLocation: string | null,
): boolean {
  if (!vacancy.location?.trim() || vacancy.workType === "REMOTE") return true;
  if (!cvLocation?.trim()) return true;
  return locationMatches(vacancy.location, cvLocation);
}

/**
 * 1-bosqich (AI siz): ochiq + saqlangan CV, faol talaba, ish turi (SQL da), til va joylashuv (kodda).
 * Tartib: ko'nikma mosligi, keyin kalit so'zlar, keyin yangi saqlanganlar.
 */
export async function filterCandidates(
  vacancy: Pick<
    Vacancy,
    "title" | "rawText" | "skills" | "languages" | "location" | "workType"
  >,
  filters: CandidateReadinessFilter = {},
): Promise<{
  candidates: CandidateRow[];
  stats: FilterStats;
  terms: string[];
}> {
  const terms = vacancyTerms(vacancy);
  const skills = [
    ...new Set(vacancy.skills.map((skill) => skill.trim().toLowerCase())),
  ];
  const workType: WorkType | null = vacancy.workType;
  const hasProfileFilter = Boolean(
    filters.professionId ||
    filters.personalityGroup ||
    filters.typeCode ||
    filters.languageBand ||
    filters.experienceBand,
  );
  const extraUserWhere = {
    status: "ACTIVE" as const,
    role: "STUDENT" as const,
    ...(hasProfileFilter
      ? {
          readinessProfiles: {
            some: {
              ...(filters.professionId
                ? { professionId: filters.professionId }
                : {}),
              ...(filters.personalityGroup
                ? { personalityGroup: filters.personalityGroup }
                : {}),
              ...(filters.typeCode ? { typeCode: filters.typeCode } : {}),
              ...(filters.languageBand
                ? { languageBand: filters.languageBand }
                : {}),
              ...(filters.experienceBand
                ? { experienceBand: filters.experienceBand }
                : {}),
            },
          },
        }
      : {}),
    ...(filters.language
      ? {
          userLanguages: {
            some: {
              language: {
                contains: filters.language.toLowerCase(),
                mode: "insensitive" as const,
              },
            },
          },
        }
      : {}),
  };

  const [visible, rows] = await Promise.all([
    db.cv.count({
      where: {
        isVisible: true,
        savedAt: { not: null },
        user: extraUserWhere,
      },
    }),
    db.$queryRaw<
      Array<
        Omit<CandidateRow, "skillHits"> & {
          skillHits: number;
          workTypeMatches: boolean;
        }
      >
    >(Prisma.sql`
      SELECT c.id, c.language, c.skills, c.languages, c.location,
        COALESCE((c.privacy->>'hideAddress')::boolean, false) AS "hideAddress",
        c."savedAt",
        cardinality(ARRAY(SELECT unnest(c.skills) INTERSECT SELECT unnest(${skills}::text[])))::int AS "skillHits",
        ARRAY(SELECT t FROM unnest(${terms}::text[]) AS t WHERE strpos(c."searchText", t) > 0) AS "matchedTerms",
        (${workType}::text IS NULL OR cardinality(c."workTypes") = 0
         OR ${workType}::text::"WorkType" = ANY(c."workTypes")) AS "workTypeMatches"
      FROM "Cv" c
      JOIN "User" u ON u.id = c."userId"
      WHERE c."isVisible" AND c."savedAt" IS NOT NULL
        AND u.status = 'ACTIVE' AND u.role = 'STUDENT'
        AND (${hasProfileFilter}::boolean = false OR EXISTS (
          SELECT 1 FROM "ReadinessProfile" rp WHERE rp."userId" = u.id
          AND (${filters.professionId ?? null}::text IS NULL OR rp."professionId" = ${filters.professionId ?? null})
          AND (${filters.personalityGroup ?? null}::text IS NULL OR rp."personalityGroup" = ${filters.personalityGroup ?? null})
          AND (${filters.typeCode ?? null}::text IS NULL OR rp."typeCode" = ${filters.typeCode ?? null})
          AND (${filters.languageBand ?? null}::text IS NULL OR rp."languageBand" = ${filters.languageBand ?? null})
          AND (${filters.experienceBand ?? null}::text IS NULL OR rp."experienceBand" = ${filters.experienceBand ?? null})
        ))
        AND (${filters.language ?? null}::text IS NULL OR EXISTS (
          SELECT 1 FROM "UserLanguage" ul WHERE ul."userId" = u.id
          AND ul.language ILIKE '%' || ${filters.language ?? ""} || '%'
        ))
      ORDER BY
        "workTypeMatches" DESC,
        "skillHits" DESC,
        cardinality(ARRAY(SELECT t FROM unnest(${terms}::text[]) AS t WHERE strpos(c."searchText", t) > 0)) DESC,
        c."savedAt" DESC,
        c.id
      LIMIT ${SQL_ROW_CAP}
    `),
  ]);

  const hasTerms = terms.length > 0;
  const isRelevant = (row: CandidateRow) =>
    !hasTerms || row.skillHits > 0 || row.matchedTerms.length > 0;

  let droppedWorkType = 0;
  let droppedLanguage = 0;
  let droppedLocation = 0;
  const passed: CandidateRow[] = [];
  const softFallback: CandidateRow[] = [];
  for (const row of rows) {
    const cleanRow: CandidateRow = {
      id: row.id,
      language: row.language,
      skills: row.skills,
      languages: row.languages,
      location: row.location,
      hideAddress: row.hideAddress,
      savedAt: row.savedAt,
      skillHits: row.skillHits,
      matchedTerms: row.matchedTerms,
    };
    if (!isRelevant(cleanRow)) {
      continue;
    }
    if (!row.workTypeMatches) {
      droppedWorkType++;
      softFallback.push(cleanRow);
    } else if (!languagesMatch(vacancy.languages, cleanRow)) {
      droppedLanguage++;
      softFallback.push(cleanRow);
    } else if (!locationPasses(vacancy, cleanRow.location)) {
      droppedLocation++;
      softFallback.push(cleanRow);
    } else {
      passed.push(cleanRow);
    }
  }

  // Faqat talab ko'nikma yoki kalit so'zlariga mos kelgan nomzodlar qaytariladi
  // (to'liq filtrdan o'tganlar birinchi, qolgan mos nomzodlar zaxira sifatida).
  const combined =
    passed.length >= MAX_CANDIDATES
      ? passed.slice(0, MAX_CANDIDATES)
      : [...passed, ...softFallback].slice(0, MAX_CANDIDATES);

  return {
    candidates: combined,
    terms,
    stats: {
      visible,
      droppedWorkType,
      droppedLanguage,
      droppedLocation,
      passed: passed.length,
    },
  };
}
