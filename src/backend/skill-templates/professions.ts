import "server-only";
import { db } from "@/backend/db";
import {
  localizedProfessionName,
  type SupportedLocale,
} from "@/backend/skill-templates/service";

export type ProfessionAreaOption = {
  id: string;
  name: string;
  professions: Array<{
    id: string;
    name: string;
    hasSkillTemplate: boolean;
  }>;
};

export async function loadProfessionAreas(
  locale: SupportedLocale,
): Promise<ProfessionAreaOption[]> {
  const areas = await db.profession.findMany({
    where: { parentId: null, isActive: true },
    orderBy: { sort: "asc" },
    select: {
      id: true,
      nameUz: true,
      nameKk: true,
      nameRu: true,
      nameEn: true,
      children: {
        where: { isActive: true },
        orderBy: { sort: "asc" },
        select: {
          id: true,
          nameUz: true,
          nameKk: true,
          nameRu: true,
          nameEn: true,
          _count: { select: { skillTemplates: true } },
        },
      },
    },
  });

  return areas.map((a) => ({
    id: a.id,
    name: localizedProfessionName(a, locale),
    professions: a.children.map((p) => ({
      id: p.id,
      name: localizedProfessionName(p, locale),
      hasSkillTemplate: p._count.skillTemplates > 0,
    })),
  }));
}
