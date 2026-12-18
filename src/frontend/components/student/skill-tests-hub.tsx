"use client";

import { useState } from "react";
import { postJson } from "@/backend/client/api";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import type { SkillTestBadge } from "@/backend/skill-tests/service";
import { Link } from "@/i18n/navigation";

type CatalogItem = {
  key: string;
  name: string;
  description: string;
  questionCount: number;
};

type QuestionItem = {
  id: string;
  prompt: string;
  options: string[];
};

type ActiveTest = {
  key: string;
  name: string;
  description: string;
  questions: QuestionItem[];
};

const COPY: Record<
  SkillTestLocale,
  {
    backToAccount: string;
    title: string;
    subtitle: string;
    questionsLabel: (n: number) => string;
    startBtn: string;
    retakeBtn: string;
    notTaken: string;
    submitBtn: string;
    submitting: string;
    cancelBtn: string;
    answeredCount: (done: number, total: number) => string;
    resultTitle: string;
    resultSaved: string;
    backToList: string;
    loading: string;
    errorLoad: string;
  }
> = {
  uz: {
    backToAccount: "← Kabinetga qaytish",
    title: "Ko'nikma testlari",
    subtitle:
      "Testdan o'ting va CV'ngizda tasdiqlangan daraja belgisini oling (masalan: ✓ Excel · O'rta). HR'lar bu belgini darhol ko'radi.",
    questionsLabel: (n) => `${n} ta savol`,
    startBtn: "Testni boshlash",
    retakeBtn: "Qayta topshirish",
    notTaken: "Topshirilmagan",
    submitBtn: "Natijani saqlash",
    submitting: "Tekshirilmoqda...",
    cancelBtn: "Bekor qilish",
    answeredCount: (d, t) => `${d} / ${t} savolga javob berildi`,
    resultTitle: "Natijangiz saqlandi!",
    resultSaved: "Bu belgi endi CV'ngizda va HR nomzodlar ro'yxatida ko'rinadi.",
    backToList: "Boshqa testlarga qaytish",
    loading: "Yuklanmoqda...",
    errorLoad: "Testni yuklab bo'lmadi. Qayta urinib ko'ring.",
  },
  kk: {
    backToAccount: "← Kabinetke qaytıw",
    title: "Kónlikpe testleri",
    subtitle:
      "Testten ótiń hám CV'ńızda tastıyıqlanǵan dáreje belgisin alıń (mısalı: ✓ Excel · Orta). HR'lar bul belgini dárhal kóredi.",
    questionsLabel: (n) => `${n} soraw`,
    startBtn: "Testti baslaw",
    retakeBtn: "Qayta tapsırıw",
    notTaken: "Tapsırılmaǵan",
    submitBtn: "Nátiyjeni saqlaw",
    submitting: "Tekserilmekte...",
    cancelBtn: "Biykar etiw",
    answeredCount: (d, t) => `${d} / ${t} sorawǵa juwap berildi`,
    resultTitle: "Nátiyjeńiz saqlandı!",
    resultSaved: "Bul belgi endi CV'ńızda hám HR talabanlar diziminde kórinedi.",
    backToList: "Basqa testlerge qaytıw",
    loading: "Júklenbekte...",
    errorLoad: "Testti júklep bolmadı. Qayta urınıp kóriń.",
  },
  ru: {
    backToAccount: "← Назад в кабинет",
    title: "Тесты навыков",
    subtitle:
      "Пройдите тест и получите подтверждённый значок уровня в CV (например: ✓ Excel · Средний). Работодатели видят его сразу.",
    questionsLabel: (n) => `${n} вопросов`,
    startBtn: "Начать тест",
    retakeBtn: "Пройти снова",
    notTaken: "Не пройден",
    submitBtn: "Сохранить результат",
    submitting: "Проверка...",
    cancelBtn: "Отмена",
    answeredCount: (d, t) => `Отвечено ${d} из ${t}`,
    resultTitle: "Результат сохранён!",
    resultSaved: "Значок теперь отображается в вашем CV и в списке кандидатов у HR.",
    backToList: "Вернуться к тестам",
    loading: "Загрузка...",
    errorLoad: "Не удалось загрузить тест. Попробуйте снова.",
  },
  en: {
    backToAccount: "← Back to dashboard",
    title: "Skill Verification Tests",
    subtitle:
      "Pass a short test to earn a verified skill badge on your CV (e.g. ✓ Excel · Intermediate). Employers see it immediately.",
    questionsLabel: (n) => `${n} questions`,
    startBtn: "Start test",
    retakeBtn: "Retake test",
    notTaken: "Not taken",
    submitBtn: "Submit answers",
    submitting: "Grading...",
    cancelBtn: "Cancel",
    answeredCount: (d, t) => `${d} / ${t} answered`,
    resultTitle: "Result saved!",
    resultSaved: "Your badge now appears on your CV and in employer candidate lists.",
    backToList: "Back to all tests",
    loading: "Loading...",
    errorLoad: "Could not load the test. Please try again.",
  },
};

export function SkillTestsHub({
  locale,
  catalog,
  initialResults,
}: {
  locale: SkillTestLocale;
  catalog: CatalogItem[];
  initialResults: SkillTestBadge[];
}) {
  const c = COPY[locale];
  const [results, setResults] = useState<SkillTestBadge[]>(initialResults);
  const [activeTest, setActiveTest] = useState<ActiveTest | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<SkillTestBadge | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resultByKey = new Map(results.map((r) => [r.skillKey, r]));

  async function startTest(key: string) {
    setError(null);
    setLastResult(null);
    setLoadingKey(key);
    try {
      const res = await fetch(
        `/api/skill-tests/${encodeURIComponent(key)}?locale=${locale}`,
      );
      if (!res.ok) {
        setError(c.errorLoad);
        return;
      }
      const data = (await res.json()) as ActiveTest;
      setActiveTest(data);
      setAnswers({});
    } catch {
      setError(c.errorLoad);
    } finally {
      setLoadingKey(null);
    }
  }

  async function handleSubmit() {
    if (!activeTest || submitting) return;
    setSubmitting(true);
    setError(null);
    const res = await postJson<{ result: SkillTestBadge }>(
      `/api/skill-tests/${encodeURIComponent(activeTest.key)}/submit`,
      { answers, locale },
    );
    setSubmitting(false);
    if (!res.ok) {
      setError(c.errorLoad);
      return;
    }
    const saved = res.data.result;
    setResults((prev) => [
      saved,
      ...prev.filter((r) => r.skillKey !== saved.skillKey),
    ]);
    setLastResult(saved);
    setActiveTest(null);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/account"
            className="text-xs font-bold text-[#6f6761] hover:text-[#d8530e]"
          >
            {c.backToAccount}
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#1c1917]">
            {c.title}
          </h1>
          <p className="mt-1 text-sm text-[#6f6761]">{c.subtitle}</p>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      ) : null}

      {lastResult ? (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/90 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-base font-extrabold text-emerald-900">
                {c.resultTitle}
              </p>
              <p className="mt-1 text-sm text-emerald-800">{c.resultSaved}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-extrabold text-white">
              ✓ {lastResult.skillName} · {lastResult.levelLabel} (
              {lastResult.score}/{lastResult.total})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLastResult(null)}
            className="mt-4 cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-bold text-emerald-900 shadow-xs hover:bg-emerald-100"
          >
            {c.backToList}
          </button>
        </div>
      ) : null}

      {activeTest ? (
        <div className="space-y-5 rounded-3xl border border-[#ece6e0] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eae4] pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#1c1917]">
                {activeTest.name}
              </h2>
              <p className="text-xs font-medium text-[#6f6761]">
                {c.answeredCount(
                  Object.keys(answers).length,
                  activeTest.questions.length,
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTest(null)}
              className="cursor-pointer rounded-xl border border-[#e5ddd6] px-3 py-1.5 text-xs font-bold text-[#57504a] hover:bg-[#faf8f6]"
            >
              {c.cancelBtn}
            </button>
          </div>

          <div className="space-y-5">
            {activeTest.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-2xl border border-[#f0eae4] bg-[#fcfaf8] p-4"
              >
                <p className="text-sm font-bold text-[#1c1917]">
                  {idx + 1}. {q.prompt}
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.id] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${
                          selected
                            ? "border-[#f05a12] bg-[#fff3ec] text-[#b83f06] shadow-xs"
                            : "border-[#e7dfd8] bg-white text-[#3c3632] hover:border-[#f05a12]/50"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#f0eae4] pt-4">
            <button
              type="button"
              onClick={() => setActiveTest(null)}
              className="cursor-pointer rounded-xl border border-[#e5ddd6] px-4 py-2.5 text-xs font-bold text-[#57504a]"
            >
              {c.cancelBtn}
            </button>
            <button
              type="button"
              disabled={
                submitting ||
                Object.keys(answers).length < activeTest.questions.length
              }
              onClick={handleSubmit}
              className="cursor-pointer rounded-xl bg-[#1c1917] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#332e2b] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitting ? c.submitting : c.submitBtn}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {catalog.map((item) => {
            const existing = resultByKey.get(item.key);
            return (
              <div
                key={item.key}
                className="flex flex-col justify-between gap-4 rounded-3xl border border-[#ece6e0] bg-white p-5 shadow-xs transition hover:border-[#f05a12]/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-extrabold text-[#1c1917]">
                      {item.name}
                    </h2>
                    {existing ? (
                      <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700">
                        ✓ {existing.levelLabel} · {existing.score}/{existing.total}
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center rounded-full bg-[#f5f1ed] px-2.5 py-0.5 text-[11px] font-bold text-[#78706a]">
                        {c.notTaken}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#6f6761]">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#f3ede7] pt-3">
                  <span className="text-[11px] font-bold text-[#8c847e]">
                    {c.questionsLabel(item.questionCount)}
                  </span>
                  <button
                    type="button"
                    disabled={loadingKey === item.key}
                    onClick={() => startTest(item.key)}
                    className="cursor-pointer rounded-xl bg-[#1c1917] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#f05a12] disabled:opacity-50"
                  >
                    {loadingKey === item.key
                      ? c.loading
                      : existing
                        ? c.retakeBtn
                        : c.startBtn}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
