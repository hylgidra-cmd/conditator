import type { SkillTestLevel } from "@prisma/client";
import { db } from "@/backend/db";
import { ApiError } from "@/backend/http/errors";
import {
  SKILL_LEVEL_LABELS,
  SKILL_TEST_BY_KEY,
  SKILL_TEST_CATALOG,
  type SkillTestLocale,
  scoreToSkillLevel,
} from "./catalog";

export type SkillTestBadge = {
  skillKey: string;
  skillName: string;
  score: number;
  total: number;
  level: SkillTestLevel;
  levelLabel: string;
  testedAt: string;
};

export async function getUserSkillTests(
  userId: string,
  locale: SkillTestLocale = "uz",
): Promise<SkillTestBadge[]> {
  try {
    const rows = await db.skillTestResult.findMany({
      where: { userId },
      orderBy: { testedAt: "desc" },
    });
    return rows.map((row) => {
      const def = SKILL_TEST_BY_KEY.get(row.skillKey);
      return {
        skillKey: row.skillKey,
        skillName: def ? def.name[locale] : row.skillName,
        score: row.score,
        total: row.total,
        level: row.level,
        levelLabel: SKILL_LEVEL_LABELS[row.level][locale],
        testedAt: row.testedAt.toISOString(),
      };
    });
  } catch {
    return [];
  }
}

export async function getUsersSkillTestsMap(
  userIds: string[],
  locale: SkillTestLocale = "uz",
): Promise<Map<string, SkillTestBadge[]>> {
  const map = new Map<string, SkillTestBadge[]>();
  if (userIds.length === 0) return map;
  try {
    const rows = await db.skillTestResult.findMany({
      where: { userId: { in: userIds } },
      orderBy: { score: "desc" },
    });
    for (const row of rows) {
      const def = SKILL_TEST_BY_KEY.get(row.skillKey);
      const badge: SkillTestBadge = {
        skillKey: row.skillKey,
        skillName: def ? def.name[locale] : row.skillName,
        score: row.score,
        total: row.total,
        level: row.level,
        levelLabel: SKILL_LEVEL_LABELS[row.level][locale],
        testedAt: row.testedAt.toISOString(),
      };
      const list = map.get(row.userId) ?? [];
      list.push(badge);
      map.set(row.userId, list);
    }
  } catch {
    // Jadval hali yaratilmagan bo'lsa bo'sh map qaytaradi.
  }
  return map;
}

export function listSkillTestCatalog(locale: SkillTestLocale) {
  return SKILL_TEST_CATALOG.map((def) => ({
    key: def.key,
    name: def.name[locale],
    description: def.description[locale],
    questionCount: def.questions.length,
  }));
}

export function getSkillTestQuestions(
  skillKey: string,
  locale: SkillTestLocale,
) {
  const def = SKILL_TEST_BY_KEY.get(skillKey);
  if (!def) throw new ApiError(404, "NOT_FOUND");
  return {
    key: def.key,
    name: def.name[locale],
    description: def.description[locale],
    questions: def.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt[locale],
      options: q.options.map((opt) => opt[locale]),
    })),
  };
}

export async function submitSkillTest(
  userId: string,
  skillKey: string,
  answers: Record<string, number>,
  locale: SkillTestLocale = "uz",
): Promise<SkillTestBadge> {
  const def = SKILL_TEST_BY_KEY.get(skillKey);
  if (!def) throw new ApiError(404, "NOT_FOUND");

  let score = 0;
  for (const q of def.questions) {
    if (answers[q.id] === q.correctIndex) {
      score += 1;
    }
  }
  const total = def.questions.length;
  const level = scoreToSkillLevel(score, total);
  const now = new Date();

  const saved = await db.skillTestResult.upsert({
    where: { userId_skillKey: { userId, skillKey: def.key } },
    create: {
      userId,
      skillKey: def.key,
      skillName: def.name.uz,
      score,
      total,
      level,
      testedAt: now,
    },
    update: {
      skillName: def.name.uz,
      score,
      total,
      level,
      testedAt: now,
    },
  });

  return {
    skillKey: saved.skillKey,
    skillName: def.name[locale],
    score: saved.score,
    total: saved.total,
    level: saved.level,
    levelLabel: SKILL_LEVEL_LABELS[saved.level][locale],
    testedAt: saved.testedAt.toISOString(),
  };
}
