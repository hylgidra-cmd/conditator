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
      <div className="rounded-3xl border border-[#ECEEF5] bg-white p-12 text-center">
        <h2 className="text-lg font-extrabold text-[#18181B]">
          {c.emptyTitle}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#71717A]">
          {c.emptyDesc}
        </p>
        <Link
          href="/company/vacancies/new"
          className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-[#A5A6F6] px-5 text-xs font-extrabold text-[#18181B] transition hover:bg-[#9495F2]"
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
      {/* Top Filters (Mockup #7) */}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="text-[11px] font-bold text-[#71717A] dark:text-[#9898A6]">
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
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E5E7F0] bg-white px-3 text-xs font-bold text-[#18181B] outline-none focus:border-[#A5A6F6] dark:border-[#272730] dark:bg-[#1A1A20] dark:text-[#F4F4F6]"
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
          <span className="text-[11px] font-bold text-[#71717A] dark:text-[#9898A6]">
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
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E5E7F0] bg-white px-3 text-xs font-bold text-[#18181B] outline-none focus:border-[#A5A6F6] dark:border-[#272730] dark:bg-[#1A1A20] dark:text-[#F4F4F6]"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-bold text-[#71717A] dark:text-[#9898A6]">
            {c.testLevelLabel}
          </span>
          <select
            value={minTestLevel}
            onChange={(e) => {
              const nextLvl = e.target.value as "" | SkillTestLevel;
              setMinTestLevel(nextLvl);
              void refresh(vacancyId, limit, nextLvl, false);
            }}
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E5E7F0] bg-white px-3 text-xs font-bold text-[#18181B] outline-none focus:border-[#A5A6F6] dark:border-[#272730] dark:bg-[#1A1A20] dark:text-[#F4F4F6]"
          >
            <option value="">{c.testAll}</option>
            <option value="BEGINNER">{c.testBeginner}</option>
            <option value="INTERMEDIATE">{c.testIntermediate}</option>
            <option value="ADVANCED">{c.testAdvanced}</option>
          </select>
        </label>
      </div>

      {/* 4 Soha Statistikasi Cards — Periwinkle Hero Card #1 + 3 White/Dark Cards */}
      {stats ? (
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#A5A6F6] p-4 text-[#18181B] shadow-[0_6px_18px_-6px_rgba(165,166,246,0.65)]">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#18181B]/80">
                {c.fieldTotal}
              </p>
              <p className="mt-1 text-2xl font-black tabular-nums">
                {stats.total}
              </p>
              <p className="mt-0.5 truncate text-[11px] font-semibold text-[#18181B]/75">
                {stats.field}
              </p>
            </div>
            <svg
              aria-hidden
              width="48"
              height="42"
              viewBox="0 0 60 52"
              fill="none"
              className="hidden shrink-0 sm:block"
            >
              <rect x="6" y="10" width="32" height="32" rx="5" fill="#FFF7F2" stroke="#18181B" strokeWidth="1.7" />
              <circle cx="17" cy="22" r="4" fill="#F08A5D" stroke="#18181B" strokeWidth="1.5" />
              <path d="M25 20h9M25 25h7M13 33h18" stroke="#18181B" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="44" cy="30" r="9" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.7" />
              <path d="M51 37l5 5" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="rounded-2xl border border-[#ECEEF5] bg-white p-4 dark:border-[#272730] dark:bg-[#1A1A20]">
            <p className="text-xs font-bold text-[#71717A] dark:text-[#9898A6]">{c.bucket80}</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
              {stats.buckets["80-100"]}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A] dark:text-[#9898A6]">
              <span className="inline-block size-2 rounded-full bg-emerald-500" />
              {c.bucket80Sub}
            </p>
          </div>
          <div className="rounded-2xl border border-[#ECEEF5] bg-white p-4 dark:border-[#272730] dark:bg-[#1A1A20]">
            <p className="text-xs font-bold text-[#71717A] dark:text-[#9898A6]">{c.bucket50}</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
              {stats.buckets["50-79"]}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A] dark:text-[#9898A6]">
              <span className="inline-block size-2 rounded-full bg-[#F08A5D]" />
              {c.bucket50Sub}
            </p>
          </div>
          <div className="rounded-2xl border border-[#ECEEF5] bg-white p-4 dark:border-[#272730] dark:bg-[#1A1A20]">
            <p className="text-xs font-bold text-[#71717A] dark:text-[#9898A6]">{c.bucket0}</p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
              {stats.buckets["0-49"]}
            </p>
            <p className="mt-0.5 text-[11px] text-[#8E92A4]">{c.bucket0Sub}</p>
          </div>
        </div>
      ) : null}

      {/* Ranked Candidates + Right Preview (Mockup #7) */}
      {loading ? (
        <div className="rounded-2xl border border-[#ECEEF5] bg-white p-8 text-center text-sm font-bold text-[#71717A] dark:border-[#272730] dark:bg-[#1A1A20] dark:text-[#9898A6]">
          {c.loading}
        </div>
      ) : candidates.length === 0 ? (
        <div className="rounded-2xl border border-[#ECEEF5] bg-white p-10 text-center text-sm font-medium text-[#71717A] dark:border-[#272730] dark:bg-[#1A1A20] dark:text-[#9898A6]">
          {c.noMatches}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_310px]">
          <div className="space-y-3">
            {candidates.map((cand, idx) => {
              const isSelected = active?.cvId === cand.cvId;
              return (
                <button
                  key={cand.cvId}
                  type="button"
                  onClick={() => setSelectedCvId(cand.cvId)}
                  className={`block w-full cursor-pointer rounded-2xl border bg-white p-4 text-left transition dark:bg-[#1A1A20] ${
                    isSelected
                      ? "border-[#A5A6F6] shadow-xs ring-2 ring-[#A5A6F6]/30"
                      : "border-[#ECEEF5] hover:border-[#D4D7E5] dark:border-[#272730] dark:hover:border-[#3F3F4E]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="pt-1.5 text-xs font-bold text-[#8E92A4]">
                      #{idx + 1}
                    </span>
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FDECE4] text-xs font-extrabold text-[#D85A28]">
                      {cand.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="truncate text-sm font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
                          {cand.fullName}
                        </p>
                        {cand.educationLine ? (
                          <span className="truncate text-xs text-[#71717A] dark:text-[#9898A6]">
                            {cand.educationLine}
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#ECEEF5] dark:bg-[#272730]">
                          <div
                            className={`h-full rounded-full ${
                              cand.matchScore >= 80
                                ? "bg-[#A5A6F6]"
                                : "bg-[#F08A5D]"
                            }`}
                            style={{ width: `${cand.matchScore}%` }}
                          />
                        </div>
                        <span className="text-xs font-extrabold text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                          {cand.matchScore}%
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {cand.matchedSkills.map((sk) => (
                          <span
                            key={`ok-${sk}`}
                            className="rounded-lg border border-[#ECEEF5] bg-[#F7F8FC] px-2 py-0.5 text-[11px] font-semibold text-[#18181B] dark:border-[#272730] dark:bg-[#22222A] dark:text-[#F4F4F6]"
                          >
                            <span className="text-emerald-600 dark:text-emerald-400">✓</span> {sk}
                          </span>
                        ))}
                        {cand.missingSkills.map((sk) => (
                          <span
                            key={`no-${sk}`}
                            className="rounded-lg bg-[#FDECE4] px-2 py-0.5 text-[11px] font-semibold text-[#B85227] dark:bg-[#F08A5D]/15 dark:text-[#F08A5D]"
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
            <aside className="h-fit rounded-2xl border border-[#ECEEF5] bg-white p-5 lg:sticky lg:top-24 dark:border-[#272730] dark:bg-[#1A1A20]">
              <p className="text-sm font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
                {active.fullName}
              </p>
              <p className="mt-1.5 text-4xl font-black tracking-tight text-[#18181B] tabular-nums dark:text-[#F4F4F6]">
                {active.matchScore}%
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#71717A] dark:text-[#9898A6]">
                {c.matchSub(active.skillsMatched, active.skillsTotal)}
              </p>

              <div className="mt-4 border-t border-[#ECEEF5] pt-3.5 dark:border-[#272730]">
                <p className="text-xs font-bold text-[#71717A] dark:text-[#9898A6]">
                  {c.verifiedTests}
                </p>
                {active.skillTests.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {active.skillTests.map((t) => (
                      <span
                        key={t.skillKey}
                        className="rounded-lg border border-[#ECEEF5] bg-[#F7F8FC] px-2 py-0.5 text-[11px] font-semibold text-[#18181B] dark:border-[#272730] dark:bg-[#22222A] dark:text-[#F4F4F6]"
                      >
                        <span className="text-emerald-600 dark:text-emerald-400">✓</span> {t.skillName} ·{" "}
                        {t.levelLabel}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-[#8E92A4]">{c.noTests}</p>
                )}
              </div>

              <div className="mt-4 border-t border-[#ECEEF5] pt-3.5 dark:border-[#272730]">
                <p className="text-xs font-bold text-[#71717A] dark:text-[#9898A6]">
                  {c.missingSkills}
                </p>
                {active.missingSkills.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {active.missingSkills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-lg bg-[#FDECE4] px-2 py-0.5 text-[11px] font-semibold text-[#B85227] dark:bg-[#F08A5D]/15 dark:text-[#F08A5D]"
                      >
                        ✕ {sk}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-[#8E92A4]">{c.noneLabel}</p>
                )}
              </div>

              <div className="mt-5 flex gap-2">
                <Link
                  href="/chat"
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#A5A6F6] px-3 text-xs font-extrabold text-[#18181B] transition hover:bg-[#9495F2]"
                >
                  {c.sendMsg}
                </Link>
                <Link
                  href={`/company/vacancies/${vacancyId}/candidates/${active.cvId}`}
                  className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-[#E5E7F0] bg-white px-3 text-xs font-bold text-[#18181B] transition hover:bg-[#F7F8FC] dark:border-[#272730] dark:bg-[#22222A] dark:text-[#F4F4F6] dark:hover:bg-[#2C2C36]"
                >
                  {c.openCv}
                </Link>
              </div>
            </aside>
          ) : null}
        </div>
      )}
    </div>
  );
}
