"use client";

import type { SkillTestLevel } from "@prisma/client";
import { useState } from "react";
import type {
  RankedVacancyCandidate,
  VacancyFieldStats,
} from "@/backend/match/vacancy-fit";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { Link } from "@/i18n/navigation";

export type HrVacancyOption = {
  id: string;
  title: string;
  location: string | null;
  candidatesNeeded: number;
};

const COPY: Record<
  SkillTestLocale,
  {
    emptyTitle: string;
    emptyDesc: string;
    postBtn: string;
    vacancyLabel: string;
    neededLabel: string;
    testLevelLabel: string;
    testAll: string;
    testBeginner: string;
    testIntermediate: string;
    testAdvanced: string;
    fieldTotal: string;
    bucket80: string;
    bucket80Sub: string;
    bucket50: string;
    bucket50Sub: string;
    bucket0: string;
    bucket0Sub: string;
    noMatches: string;
    matchSub: (m: number, t: number) => string;
    verifiedTests: string;
    noTests: string;
    missingSkills: string;
    noneLabel: string;
    sendMsg: string;
    openCv: string;
    loading: string;
  }
> = {
  uz: {
    emptyTitle: "Nomzodlarni ko'rish uchun vakansiya joylang",
    emptyDesc:
      "Avval vakansiya e'lon qiling — shunda tizim aynan shu vakansiyaga eng mos nomzodlarni foiz bilan ko'rsatadi.",
    postBtn: "+ Vakansiya joylash",
    vacancyLabel: "Vakansiya",
    neededLabel: "Nechta nomzod kerak?",
    testLevelLabel: "Minimal test darajasi",
    testAll: "Hammasi",
    testBeginner: "Boshlang'ich+",
    testIntermediate: "O'rta+",
    testAdvanced: "Yuqori",
    fieldTotal: "Sohada jami",
    bucket80: "80–100% mos",
    bucket80Sub: "yashil",
    bucket50: "50–79% mos",
    bucket50Sub: "sariq",
    bucket0: "50% dan past",
    bucket0Sub: "ko'rsatilmaydi",
    noMatches: "Ushbu vakansiya uchun 50% va undan yuqori mos nomzodlar hali topilmadi.",
    matchSub: (m, t) => `vakansiyaga moslik · ${m}/${t} ko'nikma`,
    verifiedTests: "Test bilan tasdiqlangan",
    noTests: "Test topshirmagan",
    missingSkills: "Yetishmaydi",
    noneLabel: "—",
    sendMsg: "Xabar yuborish",
    openCv: "CV ni ochish",
    loading: "Yangilanmoqda...",
  },
  kk: {
    emptyTitle: "Candidatorlardı kóriw ushın vakansiya jaylastırıń",
    emptyDesc:
      "Aldın vakansiya járiyalań — sonda sistema áyne usı vakansiyaǵa eń sáykes candidatorlardı procent penen kórsetedi.",
    postBtn: "+ Vakansiya jaylastırıw",
    vacancyLabel: "Vakansiya",
    neededLabel: "Neshe kandidat kerek?",
    testLevelLabel: "Minimal test dárejesi",
    testAll: "Barlıǵı",
    testBeginner: "Baslanǵısh+",
    testIntermediate: "Orta+",
    testAdvanced: "Joqarı",
    fieldTotal: "Tarawda jámi",
    bucket80: "80–100% sáykes",
    bucket80Sub: "jasıl",
    bucket50: "50–79% sáykes",
    bucket50Sub: "sarı",
    bucket0: "50% ten tómen",
    bucket0Sub: "kórsetilmeydi",
    noMatches: "Bul vakansiya ushın 50% hám onnan joqarı sáykes candidatorlar házirshe tabılmadı.",
    matchSub: (m, t) => `vakansiyaǵa sáykeslik · ${m}/${t} kónlikpe`,
    verifiedTests: "Test penen tastıyıqlanǵan",
    noTests: "Test tapsırmaǵan",
    missingSkills: "Jetispeydi",
    noneLabel: "—",
    sendMsg: "Xabar jiberiw",
    openCv: "CV di ashıw",
    loading: "Jańalanbaqta...",
  },
  ru: {
    emptyTitle: "Опубликуйте вакансию, чтобы видеть кандидатов",
    emptyDesc:
      "Сначала создайте вакансию — система подберёт наиболее подходящих кандидатов с точным % совпадения.",
    postBtn: "+ Новая вакансия",
    vacancyLabel: "Вакансия",
    neededLabel: "Сколько кандидатов нужно?",
    testLevelLabel: "Минимальный уровень теста",
    testAll: "Все",
    testBeginner: "Начальный+",
    testIntermediate: "Средний+",
    testAdvanced: "Высокий",
    fieldTotal: "Всего в сфере",
    bucket80: "80–100% совпадение",
    bucket80Sub: "зелёный",
    bucket50: "50–79% совпадение",
    bucket50Sub: "жёлтый",
    bucket0: "Ниже 50%",
    bucket0Sub: "не показываются",
    noMatches: "Для этой вакансии пока нет кандидатов с совпадением от 50% и выше.",
    matchSub: (m, t) => `совпадение · ${m}/${t} навыков`,
    verifiedTests: "Подтверждено тестом",
    noTests: "Тесты не пройдены",
    missingSkills: "Не хватает",
    noneLabel: "—",
    sendMsg: "Написать",
    openCv: "Открыть CV",
    loading: "Обновление...",
  },
  en: {
    emptyTitle: "Post a vacancy to view candidates",
    emptyDesc:
      "Publish a vacancy first — the system will rank the best matching candidates with a single match %.",
    postBtn: "+ Post vacancy",
    vacancyLabel: "Vacancy",
    neededLabel: "Candidates needed",
    testLevelLabel: "Min test level",
    testAll: "All",
    testBeginner: "Beginner+",
    testIntermediate: "Intermediate+",
    testAdvanced: "Advanced",
    fieldTotal: "Total in field",
    bucket80: "80–100% match",
    bucket80Sub: "green",
    bucket50: "50–79% match",
    bucket50Sub: "yellow",
    bucket0: "Below 50%",
    bucket0Sub: "not shown",
    noMatches: "No candidates with 50%+ match found for this vacancy yet.",
    matchSub: (m, t) => `vacancy match · ${m}/${t} skills`,
    verifiedTests: "Verified by test",
    noTests: "No tests taken",
    missingSkills: "Missing",
    noneLabel: "—",
    sendMsg: "Send message",
    openCv: "Open CV",
    loading: "Updating...",
  },
};

export function HrCandidatesBoard({
  locale,
  vacancies,
  initialVacancyId,
  initialCandidates,
  initialStats,
}: {
  locale: SkillTestLocale;
  vacancies: HrVacancyOption[];
  initialVacancyId: string | null;
  initialCandidates: RankedVacancyCandidate[];
  initialStats: VacancyFieldStats | null;
}) {
  const c = COPY[locale];
  const [vacancyId, setVacancyId] = useState<string>(initialVacancyId ?? "");
  const initialVac = vacancies.find((v) => v.id === initialVacancyId);
  const [limit, setLimit] = useState<number>(initialVac?.candidatesNeeded ?? 5);
  const [minTestLevel, setMinTestLevel] = useState<"" | SkillTestLevel>("");
  const [candidates, setCandidates] =
    useState<RankedVacancyCandidate[]>(initialCandidates);
  const [stats, setStats] = useState<VacancyFieldStats | null>(initialStats);
  const [selectedCvId, setSelectedCvId] = useState<string | null>(
    initialCandidates[0]?.cvId ?? null,
  );
  const [loading, setLoading] = useState(false);

  if (vacancies.length === 0) {
    return (
      <div className="rounded-3xl border border-[#ece6e0] bg-white p-12 text-center shadow-xs">
        <h2 className="text-lg font-extrabold text-[#1c1917]">
          {c.emptyTitle}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#6b635c]">
          {c.emptyDesc}
        </p>
        <Link
          href="/company/vacancies/new"
          className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-[#1c1917] px-5 text-xs font-extrabold text-white transition hover:bg-[#332e2b]"
        >
          {c.postBtn}
        </Link>
      </div>
    );
  }

  async function refresh(
    nextVacancyId: string,
    nextLimit: number,
    nextLevel: "" | SkillTestLevel,
    saveLimit = false,
  ) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        limit: String(Math.max(1, Math.min(50, nextLimit || 5))),
        locale,
      });
      if (nextLevel) qs.set("minTestLevel", nextLevel);
      if (saveLimit) qs.set("saveLimit", "1");

      const res = await fetch(
        `/api/vacancies/${encodeURIComponent(nextVacancyId)}/candidates?${qs.toString()}`,
      );
      if (res.ok) {
        const data = (await res.json()) as {
          candidates: RankedVacancyCandidate[];
          stats: VacancyFieldStats;
        };
        setCandidates(data.candidates);
        setStats(data.stats);
        setSelectedCvId(data.candidates[0]?.cvId ?? null);
      }
    } finally {
      setLoading(false);
    }
  }

  const active =
    candidates.find((cand) => cand.cvId === selectedCvId) ??
    candidates[0] ??
    null;

  return (
    <div className="space-y-5">
      {/* Top Filters (PDF Page 4) */}
      <div className="grid gap-3 rounded-2xl border border-[#ece6e0] bg-white p-4 sm:grid-cols-3">
        <label className="block">
          <span className="text-[11px] font-bold text-[#787069]">
            {c.vacancyLabel}
          </span>
          <select
            value={vacancyId}
            onChange={(e) => {
              const nextId = e.target.value;
              const nextVac = vacancies.find((v) => v.id === nextId);
              const nextLim = nextVac?.candidatesNeeded ?? 5;
              setVacancyId(nextId);
              setLimit(nextLim);
              void refresh(nextId, nextLim, minTestLevel, false);
            }}
            className="mt-1 h-10 w-full rounded-xl border border-[#e5ddd6] bg-[#fcfaf8] px-3 text-xs font-bold text-[#1c1917] outline-none focus:border-[#f05a12]"
          >
            {vacancies.map((v) => (
              <option key={v.id} value={v.id}>
                {v.title}
                {v.location ? ` · ${v.location}` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] font-bold text-[#787069]">
            {c.neededLabel}
          </span>
          <input
            type="number"
            min={1}
            max={50}
            value={limit}
            onChange={(e) => {
              const next = Math.max(1, Math.min(50, Number(e.target.value) || 1));
              setLimit(next);
              void refresh(vacancyId, next, minTestLevel, true);
            }}
            className="mt-1 h-10 w-full rounded-xl border border-[#e5ddd6] bg-[#fcfaf8] px-3 text-xs font-bold text-[#1c1917] outline-none focus:border-[#f05a12]"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-bold text-[#787069]">
            {c.testLevelLabel}
          </span>
          <select
            value={minTestLevel}
            onChange={(e) => {
              const nextLvl = e.target.value as "" | SkillTestLevel;
              setMinTestLevel(nextLvl);
              void refresh(vacancyId, limit, nextLvl, false);
            }}
            className="mt-1 h-10 w-full rounded-xl border border-[#e5ddd6] bg-[#fcfaf8] px-3 text-xs font-bold text-[#1c1917] outline-none focus:border-[#f05a12]"
          >
            <option value="">{c.testAll}</option>
            <option value="BEGINNER">{c.testBeginner}</option>
            <option value="INTERMEDIATE">{c.testIntermediate}</option>
            <option value="ADVANCED">{c.testAdvanced}</option>
          </select>
        </label>
      </div>

      {/* 4 Soha Statistikasi Cards */}
      {stats ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#ece6e0] bg-white p-4">
            <p className="text-xs font-bold text-[#787069]">{c.fieldTotal}</p>
            <p className="mt-1 text-2xl font-extrabold text-[#1c1917]">
              {stats.total}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#8c847e]">
              {stats.field}
            </p>
          </div>
          <div className="rounded-2xl border border-[#ece6e0] bg-white p-4">
            <p className="text-xs font-bold text-[#787069]">{c.bucket80}</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
              {stats.buckets["80-100"]}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-600">
              {c.bucket80Sub}
            </p>
          </div>
          <div className="rounded-2xl border border-[#ece6e0] bg-white p-4">
            <p className="text-xs font-bold text-[#787069]">{c.bucket50}</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600">
              {stats.buckets["50-79"]}
            </p>
            <p className="mt-0.5 text-[11px] text-amber-600">
              {c.bucket50Sub}
            </p>
          </div>
          <div className="rounded-2xl border border-[#ece6e0] bg-white p-4">
            <p className="text-xs font-bold text-[#787069]">{c.bucket0}</p>
            <p className="mt-1 text-2xl font-extrabold text-[#787069]">
              {stats.buckets["0-49"]}
            </p>
            <p className="mt-0.5 text-[11px] text-[#8c847e]">{c.bucket0Sub}</p>
          </div>
        </div>
      ) : null}

      {/* Ranked Candidates + Right Preview */}
      {loading ? (
        <div className="rounded-2xl border border-[#ece6e0] bg-white p-8 text-center text-sm font-bold text-[#787069]">
          {c.loading}
        </div>
      ) : candidates.length === 0 ? (
        <div className="rounded-2xl border border-[#ece6e0] bg-white p-10 text-center text-sm font-medium text-[#6b635c]">
          {c.noMatches}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {candidates.map((cand, idx) => {
              const isSelected = active?.cvId === cand.cvId;
              const isHigh = cand.matchScore >= 80;
              return (
                <button
                  key={cand.cvId}
                  type="button"
                  onClick={() => setSelectedCvId(cand.cvId)}
                  className={`block w-full cursor-pointer rounded-2xl border bg-white p-4 text-left transition ${
                    isSelected
                      ? "border-[#f05a12] shadow-sm ring-1 ring-[#f05a12]/20"
                      : "border-[#ece6e0] hover:border-[#d5cbc2]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="pt-1 text-xs font-extrabold text-[#8c847e]">
                      #{idx + 1}
                    </span>
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#fbece3] text-xs font-extrabold text-[#d8530e]">
                      {cand.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="truncate text-sm font-extrabold text-[#1c1917]">
                          {cand.fullName}
                        </p>
                        {cand.educationLine ? (
                          <span className="truncate text-xs text-[#787069]">
                            {cand.educationLine}
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#f0eae4]">
                          <div
                            className={`h-full rounded-full ${
                              isHigh ? "bg-emerald-600" : "bg-amber-500"
                            }`}
                            style={{ width: `${cand.matchScore}%` }}
                          />
                        </div>
                        <span className="text-xs font-extrabold text-[#1c1917] tabular-nums">
                          {cand.matchScore}%
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {cand.matchedSkills.map((sk) => (
                          <span
                            key={`ok-${sk}`}
                            className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700"
                          >
                            ✓ {sk}
                          </span>
                        ))}
                        {cand.missingSkills.map((sk) => (
                          <span
                            key={`no-${sk}`}
                            className="rounded-lg bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700"
                          >
                            ✕ {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {active ? (
            <aside className="h-fit rounded-2xl border border-[#ece6e0] bg-white p-5 lg:sticky lg:top-24">
              <p className="text-sm font-extrabold text-[#1c1917]">
                {active.fullName}
              </p>
              <p
                className={`mt-1 text-3xl font-black tabular-nums ${
                  active.matchScore >= 80 ? "text-emerald-700" : "text-amber-600"
                }`}
              >
                {active.matchScore}%
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#787069]">
                {c.matchSub(active.skillsMatched, active.skillsTotal)}
              </p>

              <div className="mt-4 border-t border-[#f2ece6] pt-3">
                <p className="text-xs font-extrabold text-[#1c1917]">
                  {c.verifiedTests}
                </p>
                {active.skillTests.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {active.skillTests.map((t) => (
                      <span
                        key={t.skillKey}
                        className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700"
                      >
                        ✓ {t.skillName} · {t.levelLabel}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-[#8c847e]">{c.noTests}</p>
                )}
              </div>

              <div className="mt-4 border-t border-[#f2ece6] pt-3">
                <p className="text-xs font-extrabold text-[#1c1917]">
                  {c.missingSkills}
                </p>
                {active.missingSkills.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {active.missingSkills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-lg bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700"
                      >
                        ✕ {sk}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-[#8c847e]">{c.noneLabel}</p>
                )}
              </div>

              <div className="mt-5 flex gap-2">
                <Link
                  href={`/company/vacancies/${vacancyId}/candidates/${active.cvId}`}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#1c1917] px-3 text-xs font-extrabold text-white transition hover:bg-[#332e2b]"
                >
                  {c.openCv}
                </Link>
                <Link
                  href="/chat"
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#e5ddd6] bg-white px-3 text-xs font-bold text-[#1c1917] transition hover:bg-[#faf8f6]"
                >
                  {c.sendMsg}
                </Link>
              </div>
            </aside>
          ) : null}
        </div>
      )}
    </div>
  );
}
