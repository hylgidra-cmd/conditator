"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { createPortal } from "react-dom";
import { CompanySubscriptionPlans } from "@/frontend/components/company/company-subscription-plans";
import { FormAlert, useErrorText } from "@/frontend/components/ui/form";
import { Link } from "@/i18n/navigation";
import { postJson } from "@/backend/client/api";
import type { MatchOutcome } from "@/backend/match/service";
import type { CandidateReadinessFilter } from "@/backend/match/candidates";
import { DecisionBadge } from "./decision-badge";

/** Shundan kam natija bo'lsa, sababi (filtr statistikasi) ko'rsatiladi. */
const FEW = 5;
const WEAK_SCORE = 50;

const PANEL_COPY = {
  kk: {
    summaryLabel: "Talaban tuwralı qısqasha",
    aiNoteLabel: "AI juwmaǵı",
    personalityMatch: "Xarakteri sáykes",
    skillsMatched: (n: number) => `Kónlikpeler: ${n} / 6`,
    buySubBtn: "🔓 Abuna satıp alıw (14 900 som)",
    activateSubBtn: "🔓 Abunanı belsendiriw",
    lockedBanner:
      "Talabanlardıń tolıq atı, telefon nomeri, Telegram, emaili hám PDF rezyumesin kóriw ushın Kompaniya Abunasın belsendiriń.",
    modalTitle: "Kompaniya Abunası — Tarifti tańlań",
    modalDesc:
      "Tarifti tańlap chek súwretin jiberiń. Admin tastıyıqlaǵannan keyin barlıq talabanlardıń kontaktleri, PDF rezyumeleri hám AI saralaw dárhal ashıladı.",
    emailMatchesBtn: "✉️ Emailǵa jiberiw",
    emailSending: "Jiberilmekte...",
    emailSent: (n: number) => `✅ ${n} ta sáykes CV emailıńızǵa jiberildi!`,
    emailEmpty: "Jiberiw ushın sáykes CV tabılmadı.",
  },
  uz: {
    summaryLabel: "Nomzod haqida qisqacha",
    aiNoteLabel: "AI xulosasi",
    personalityMatch: "Xarakteri mos",
    skillsMatched: (n: number) => `Ko'nikmalar: ${n} / 6`,
    buySubBtn: "🔓 Obuna sotib olish (14 900 so'm)",
    activateSubBtn: "🔓 Obuna faollashtirish",
    lockedBanner:
      "Nomzodlarning to'liq ismi, telefon raqami, Telegram, emaili va PDF rezyumesini ko'rish uchun Kompaniya Obunasini faollashtiring.",
    modalTitle: "Kompaniya Obunasi — Tarifni tanlang",
    modalDesc:
      "Tarifni tanlab chek rasmini yuboring. Admin tasdiqlagach barcha nomzodlarning kontaktlari, PDF rezyumelari va AI saralash darhol ochiladi.",
    emailMatchesBtn: "✉️ Emailga yuborish",
    emailSending: "Yuborilmoqda...",
    emailSent: (n: number) => `✅ ${n} ta mos CV emailingizga yuborildi!`,
    emailEmpty: "Yuborish uchun mos CV topilmadi.",
  },
  ru: {
    summaryLabel: "Кратко о кандидате",
    aiNoteLabel: "Комментарий AI",
    personalityMatch: "Характер подходит",
    skillsMatched: (n: number) => `Навыки: ${n} / 6`,
    buySubBtn: "🔓 Купить подписку (14 900 сум)",
    activateSubBtn: "🔓 Активировать подписку",
    lockedBanner:
      "Активируйте подписку компании, чтобы открыть полное имя, телефон, Telegram, email и PDF-резюме кандидатов.",
    modalTitle: "Подписка компании — выберите тариф",
    modalDesc:
      "Выберите тариф и отправьте чек. После подтверждения администратором контакты, PDF-резюме и AI-подбор откроются сразу.",
    emailMatchesBtn: "✉️ Отправить на email",
    emailSending: "Отправка...",
    emailSent: (n: number) => `✅ ${n} подходящих CV отправлено на вашу почту!`,
    emailEmpty: "Нет подходящих CV для отправки.",
  },
  en: {
    summaryLabel: "Candidate summary",
    aiNoteLabel: "AI summary",
    personalityMatch: "Personality match",
    skillsMatched: (n: number) => `Skills: ${n} / 6`,
    buySubBtn: "🔓 Activate plan (14,900 UZS)",
    activateSubBtn: "🔓 Activate subscription",
    lockedBanner:
      "Activate a company subscription to view full candidate names, phone numbers, Telegram, email, and PDF resumes.",
    modalTitle: "Company Subscription — Choose a plan",
    modalDesc:
      "Select a plan and upload your receipt. Once approved by admin, contacts, PDF resumes, and AI matching unlock immediately.",
    emailMatchesBtn: "✉️ Send to Email",
    emailSending: "Sending...",
    emailSent: (n: number) => `✅ Sent ${n} matching CVs to your email!`,
    emailEmpty: "No matching CVs available to send.",
  },
} as const;

function scoreTone(score: number) {
  if (score >= 75)
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  if (score >= WEAK_SCORE)
    return "bg-amber-500/15 text-amber-800 dark:text-amber-300";
  return "bg-black/5 text-subtle dark:bg-white/10";
}

export function MatchPanel({
  vacancyId,
  initial,
  filters,
}: {
  vacancyId: string;
  initial: MatchOutcome;
  filters?: CandidateReadinessFilter;
}) {
  const t = useTranslations("Matches");
  const locale = useLocale();
  const langKey =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const copy = PANEL_COPY[langKey];
  const errorText = useErrorText();
  const [outcome, setOutcome] = useState(initial);
  const [running, setRunning] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string>();
  const [showCardModal, setShowCardModal] = useState(false);
  const [error, setError] = useState<string>();

  async function sendToEmail() {
    if (emailing) return;
    setEmailing(true);
    setEmailStatus(undefined);
    setError(undefined);
    const res = await postJson<{ ok: boolean; sent: boolean; count: number }>(
      `/api/vacancies/${vacancyId}/email-matches`,
      {},
    );
    setEmailing(false);
    if (res.ok) {
      setEmailStatus(
        res.data.sent ? copy.emailSent(res.data.count) : copy.emailEmpty,
      );
    } else {
      setError(res.error);
    }
  }

  async function run() {
    // Tugma bosilgan zahoti o'chadi: ketma-ket bosish takroriy so'rov yubormaydi (server ham himoyalangan).
    if (running) return;
    setRunning(true);
    setError(undefined);
    const result = await postJson<MatchOutcome>(
      `/api/vacancies/${vacancyId}/match`,
      { locale, filters },
    );
    setRunning(false);
    if (result.ok) setOutcome(result.data);
    else setError(result.error);
  }

  const { results, stats, notice, mode, pending } = outcome;
  const neverRun = mode === "ai" && results.length === 0 && pending > 0;
  const canRun = notice !== "NO_SUBSCRIPTION";
  const weak = mode === "ai" && results.some((item) => item.score < WEAK_SCORE);
  const hasLocked = results.some((item) => item.isLocked);

  return (
    <div className="space-y-5">
      <div className="border-line bg-card/90 shadow-soft space-y-3 rounded-3xl border p-5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-subtle text-sm font-medium">
            {t("considered", { count: outcome.considered })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {results.length > 0 ? (
              <button
                type="button"
                onClick={sendToEmail}
                disabled={emailing}
                className="border-line bg-canvas text-text hover:border-primary cursor-pointer rounded-2xl border px-4 py-2.5 text-xs font-extrabold transition-colors disabled:opacity-60"
              >
                {emailing ? copy.emailSending : copy.emailMatchesBtn}
              </button>
            ) : null}
            {canRun ? (
              <button
                type="button"
                onClick={run}
                disabled={running}
                aria-busy={running}
                className="bg-primary text-on-primary shadow-primary hover:bg-primary-hover cursor-pointer rounded-2xl px-5 py-2.5 text-xs font-extrabold transition-all disabled:opacity-60"
              >
                {running
                  ? t("running")
                  : neverRun || (mode === "fallback" && pending > 0)
                    ? t("run")
                    : t("refresh")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowCardModal(true)}
                className="bg-primary text-on-primary shadow-primary hover:bg-primary-hover cursor-pointer rounded-2xl px-4 py-2 text-xs font-extrabold transition-colors"
              >
                {copy.buySubBtn}
              </button>
            )}
          </div>
        </div>
        {emailStatus ? (
          <p className="text-success text-xs font-bold">{emailStatus}</p>
        ) : null}
        {running ? (
          <p className="text-subtle text-sm">{t("runningHint")}</p>
        ) : null}
        {neverRun && !running ? (
          <p className="text-sm">{t("neverRun", { count: pending })}</p>
        ) : null}
        {!neverRun && pending > 0 && !running && canRun ? (
          <p className="text-subtle text-xs">{t("pending", { count: pending })}</p>
        ) : null}
        <FormAlert>{errorText(error)}</FormAlert>
      </div>

      {notice ? (
        <div
          role="status"
          className="border-primary/30 bg-primary-soft text-primary-text flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm font-medium"
        >
          <span>{t(`notice.${notice}`)}</span>
          {notice === "NO_SUBSCRIPTION" ? (
            <button
              type="button"
              onClick={() => setShowCardModal(true)}
              className="bg-primary text-on-primary shadow-primary hover:bg-primary-hover cursor-pointer rounded-xl px-4 py-2 text-xs font-extrabold transition-colors"
            >
              {copy.activateSubBtn}
            </button>
          ) : null}
        </div>
      ) : null}

      {!neverRun && results.length === 0 && (
        <div className="border-line bg-card/90 shadow-soft space-y-1 rounded-3xl border p-6 text-sm">
          <p className="font-semibold">
            {stats.visible === 0
              ? t("few.noCvs")
              : t("few.title", { count: stats.passed })}
          </p>
          {stats.visible > 0 ? (
            <p className="text-subtle">
              {t("few.stats", {
                visible: stats.visible,
                workType: stats.droppedWorkType,
                language: stats.droppedLanguage,
                location: stats.droppedLocation,
              })}
            </p>
          ) : null}
        </div>
      )}

      {!neverRun && results.length > 0 && results.length < FEW && stats.passed < FEW ? (
        <div className="border-line bg-card/70 space-y-1 rounded-2xl border px-4 py-3 text-xs">
          <p className="text-subtle">
            {t("few.stats", {
              visible: stats.visible,
              workType: stats.droppedWorkType,
              language: stats.droppedLanguage,
              location: stats.droppedLocation,
            })}
          </p>
        </div>
      ) : null}

      {results.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-text text-lg font-extrabold">
            {mode === "ai" ? t("resultsAi") : t("resultsKeyword")}
          </h2>
          {weak ? <p className="text-subtle text-sm">{t("weak")}</p> : null}
          {hasLocked ? (
            <div className="border-primary/30 bg-primary-soft/80 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 backdrop-blur-md">
              <p className="text-text text-sm font-medium">
                {copy.lockedBanner}
              </p>
              <button
                type="button"
                onClick={() => setShowCardModal(true)}
                className="bg-primary text-on-primary shadow-primary hover:bg-primary-hover cursor-pointer rounded-xl px-5 py-2.5 text-xs font-extrabold transition-colors"
              >
                {copy.buySubBtn}
              </button>
            </div>
          ) : outcome.isVacancyUnlocked ? (
            <div className="bg-success-soft text-success rounded-2xl border border-emerald-500/30 px-4 py-3 text-sm font-medium">
              {t("unlockedBanner")}
            </div>
          ) : null}
          <ol className="space-y-4">
            {results.map((item, index) => {
              const displayName =
                item.fullName?.trim() || t("candidate", { n: index + 1 });
              const summaryText =
                item.summary?.trim() ||
                item.personality?.description?.trim() ||
                null;

              return (
                <li
                  key={item.cvId}
                  className="border-line bg-card/90 shadow-soft hover:border-primary/40 space-y-3.5 rounded-3xl border p-5 backdrop-blur-md transition-all"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-text text-base font-extrabold">
                          {displayName}
                        </h3>
                        <DecisionBadge decision={item.decision} />
                        {item.isLocked ? (
                          <span className="bg-primary-soft text-primary-text rounded-full px-2.5 py-0.5 text-xs font-semibold">
                            {t("lockedBadge")}
                          </span>
                        ) : null}
                        {item.personality?.isPersonalityMatch ? (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            {copy.personalityMatch}
                          </span>
                        ) : null}
                        {item.skillMatchCount !== null &&
                        item.skillMatchCount !== undefined &&
                        item.skillMatchCount > 0 ? (
                          <span className="bg-primary-soft text-primary-text rounded-full px-2.5 py-0.5 text-xs font-extrabold">
                            {copy.skillsMatched(item.skillMatchCount)}
                          </span>
                        ) : null}
                      </div>
                      {item.cvTitle ? (
                        <p className="text-primary-text text-sm font-bold">
                          {item.cvTitle}
                        </p>
                      ) : null}
                    </div>

                    {item.score > 0 ? (
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${scoreTone(item.score)}`}
                        title={
                          mode === "ai" ? t("scoreAi") : t("scoreKeyword")
                        }
                      >
                        {t("score", { score: item.score })}
                      </span>
                    ) : null}
                  </div>

                  {/* Nomzod haqida qisqacha summary (test javoblari o'rniga) */}
                  {summaryText ? (
                    <div className="border-line/70 bg-canvas/75 rounded-2xl border p-3.5">
                      <p className="text-subtle mb-1 text-[11px] font-extrabold tracking-wide uppercase">
                        {copy.summaryLabel}
                      </p>
                      <p className="text-text text-sm leading-relaxed">
                        {summaryText}
                      </p>
                    </div>
                  ) : null}

                  {item.reason ? (
                    <p className="text-subtle text-xs leading-relaxed">
                      <strong className="text-text">{copy.aiNoteLabel}:</strong>{" "}
                      {item.reason}
                    </p>
                  ) : null}

                  {(item.experienceLine ||
                    item.educationLine ||
                    item.location ||
                    item.personality?.typeName) && (
                    <div className="text-subtle flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium">
                      {item.experienceLine ? (
                        <span>💼 {item.experienceLine}</span>
                      ) : null}
                      {item.educationLine ? (
                        <span>🎓 {item.educationLine}</span>
                      ) : null}
                      {item.location ? (
                        <span>📍 {item.location}</span>
                      ) : null}
                      {item.personality?.typeName ? (
                        <span className="border-line bg-canvas text-text rounded-full border px-2.5 py-0.5 text-[11px] font-semibold">
                          {item.personality.typeName}
                        </span>
                      ) : null}
                    </div>
                  )}

                  {item.skills.length > 0 ? (
                    <ul className="flex flex-wrap gap-1.5">
                      {item.skills.map((skill) => (
                        <li
                          key={skill}
                          className="border-line bg-card-cool text-text rounded-lg border px-2.5 py-0.5 text-xs font-semibold"
                        >
                          {skill}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <div className="border-line/60 flex flex-wrap items-center gap-3 border-t pt-3">
                    <Link
                      href={`/company/vacancies/${vacancyId}/candidates/${item.cvId}`}
                      className="bg-primary text-on-primary shadow-primary hover:bg-primary-hover inline-flex items-center rounded-xl px-4 py-2 text-xs font-extrabold transition-all"
                    >
                      {t("openCv")}
                    </Link>
                    {!item.isLocked ? (
                      <a
                        href={`/api/cv/${item.cvId}/pdf?vacancyId=${vacancyId}`}
                        className="border-line bg-canvas text-text hover:border-primary inline-flex items-center rounded-xl border px-4 py-2 text-xs font-bold transition-colors"
                      >
                        {t("downloadPdf")}
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      {showCardModal && typeof document !== "undefined"
        ? createPortal(
            <div
              className="ds-modal-backdrop fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowCardModal(false);
              }}
            >
              <div className="ds-modal-panel border-line bg-card shadow-float max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl border p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-text text-lg font-black">
                      {copy.modalTitle}
                    </h3>
                    <p className="text-subtle mt-1 text-xs leading-relaxed">
                      {copy.modalDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCardModal(false)}
                    className="text-subtle hover:text-text cursor-pointer text-xl font-bold"
                  >
                    {"✕"}
                  </button>
                </div>

                <CompanySubscriptionPlans vacancyId={vacancyId} compact />
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
