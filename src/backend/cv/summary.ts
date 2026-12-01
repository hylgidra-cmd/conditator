import type { CvData } from "./schema";

export type SummaryLocale = "kk" | "uz" | "ru" | "en";

const COPY: Record<
  SummaryLocale,
  {
    studentFallback: string;
    educatedAt: (inst: string, field?: string | null) => string;
    workedAs: (pos: string, org?: string | null) => string;
    keySkills: (skills: string) => string;
    languages: (langs: string) => string;
    strengthsPrefix: string;
  }
> = {
  kk: {
    studentFallback: "Jas qánige",
    educatedAt: (inst, field) =>
      field ? `${inst} (${field}) boyınsha bilim alǵan` : `${inst} oqıw ornında bilim alǵan`,
    workedAs: (pos, org) =>
      org ? `${org} shólkeminde ${pos} sıpatında tájiriybege iye` : `${pos} baǵdarında tájiriybege iye`,
    keySkills: (skills) => `Tiykarǵı kónlikpeleri: ${skills}`,
    languages: (langs) => `Tiller: ${langs}`,
    strengthsPrefix: "Kúshli tárepleri",
  },
  uz: {
    studentFallback: "Yosh mutaxassis",
    educatedAt: (inst, field) =>
      field ? `${inst} (${field}) yo'nalishida tahsil olgan` : `${inst} ta'lim muassasasida tahsil olgan`,
    workedAs: (pos, org) =>
      org ? `${org} da ${pos} sifatida tajribaga ega` : `${pos} yo'nalishida tajribaga ega`,
    keySkills: (skills) => `Asosiy ko'nikmalari: ${skills}`,
    languages: (langs) => `Tillar: ${langs}`,
    strengthsPrefix: "Kuchli tomonlari",
  },
  ru: {
    studentFallback: "Молодой специалист",
    educatedAt: (inst, field) =>
      field ? `Обучение: ${inst} (${field})` : `Обучение: ${inst}`,
    workedAs: (pos, org) =>
      org ? `Опыт работы: ${pos} в ${org}` : `Опыт работы: ${pos}`,
    keySkills: (skills) => `Ключевые навыки: ${skills}`,
    languages: (langs) => `Языки: ${langs}`,
    strengthsPrefix: "Сильные стороны",
  },
  en: {
    studentFallback: "Emerging specialist",
    educatedAt: (inst, field) =>
      field ? `Studied ${field} at ${inst}` : `Educated at ${inst}`,
    workedAs: (pos, org) =>
      org ? `Experience as ${pos} at ${org}` : `Experience as ${pos}`,
    keySkills: (skills) => `Key skills: ${skills}`,
    languages: (langs) => `Languages: ${langs}`,
    strengthsPrefix: "Strengths",
  },
};

function cleanSentence(raw: string | null | undefined, maxLen = 220): string {
  if (!raw) return "";
  const compact = raw.replace(/\s+/g, " ").trim();
  if (!compact) return "";
  if (compact.length <= maxLen) return compact;
  return `${compact.slice(0, maxLen - 1).trimEnd()}…`;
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

/**
 * Ish beruvchi talabanni qidirganda test javoblari o'rniga nomzod haqida
 * tushunarli, ixcham 2-3 jumlalik xulosa (summary) tuzadi.
 */
export function buildCandidateSummary(input: {
  data: Partial<CvData> | null | undefined;
  title?: string | null;
  skills?: string[];
  languages?: string[];
  personalityDescription?: string | null;
  personalityStrengths?: string | null;
  locale: SummaryLocale;
}): string {
  const c = COPY[input.locale];
  const d = input.data ?? {};
  const parts: string[] = [];

  const goal = cleanSentence(d.goal, 200);
  if (goal) {
    parts.push(goal.endsWith(".") ? goal : `${goal}.`);
  }

  const firstExp = d.experience?.[0];
  if (firstExp?.position || firstExp?.organization) {
    const pos = (firstExp.position ?? firstExp.organization ?? "").trim();
    const org =
      firstExp.position && firstExp.organization
        ? firstExp.organization.trim()
        : null;
    if (pos) parts.push(`${c.workedAs(pos, org)}.`);
  }

  const firstEdu = d.education?.[0];
  if (firstEdu?.institution) {
    const field = [firstEdu.field, firstEdu.degree]
      .filter((v): v is string => Boolean(v && v.trim()))
      .join(", ");
    parts.push(`${c.educatedAt(firstEdu.institution.trim(), field || null)}.`);
  }

  const skills = (
    input.skills && input.skills.length > 0 ? input.skills : (d.skills ?? [])
  )
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);
  if (skills.length > 0 && parts.length < 3) {
    parts.push(`${c.keySkills(skills.join(", "))}.`);
  }

  const langs = (
    d.languages && d.languages.length > 0
      ? d.languages.map((l) => (l.level ? `${l.name} (${l.level})` : l.name))
      : (input.languages ?? [])
  )
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4);
  if (langs.length > 0 && parts.length < 3) {
    parts.push(`${c.languages(langs.join(", "))}.`);
  }

  if (parts.length < 2 && input.personalityDescription) {
    const pDesc = cleanSentence(input.personalityDescription, 160);
    if (pDesc) parts.push(pDesc.endsWith(".") ? pDesc : `${pDesc}.`);
  } else if (parts.length < 3 && input.personalityStrengths) {
    const pStr = cleanSentence(input.personalityStrengths, 110);
    if (pStr) parts.push(`${c.strengthsPrefix}: ${pStr}.`);
  }

  if (parts.length === 0) {
    const role = !isGenericTitle(input.title)
      ? input.title!.trim()
      : c.studentFallback;
    return `${role}.`;
  }

  return parts.slice(0, 3).join(" ");
}
