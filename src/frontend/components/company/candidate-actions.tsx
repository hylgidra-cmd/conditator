"use client";

import { useLocale } from "next-intl";
import { useState } from "react";
import { postJson } from "@/backend/client/api";
import { CompanySubscriptionPlans } from "@/frontend/components/company/company-subscription-plans";
import { Link } from "@/i18n/navigation";
import type { CandidateStageType } from "@prisma/client";

type Props = {
  vacancyId: string;
  cvId: string;
  initialStage?: CandidateStageType;
  initialLikes: number;
  initialLiked: boolean;
  isLocked: boolean;
  candidateName?: string;
  conversationId?: string | null;
};

const CA_COPY = {
  kk: {
    stages: [
      { value: "NEW" as CandidateStageType, label: "Jańa" },
      { value: "REVIEWING" as CandidateStageType, label: "Kórip shıǵılmaqta" },
      { value: "LIKED" as CandidateStageType, label: "Unadı" },
      { value: "INTERVIEW" as CandidateStageType, label: "Sáwbet" },
      { value: "ACCEPTED" as CandidateStageType, label: "Qabıl etildi" },
      { value: "REJECTED" as CandidateStageType, label: "Biykar etildi" },
    ],
    lockedTitle: "Talaban kontaktleri hám PDF rezyumesi qulıplanǵan",
    lockedDesc: "Kompaniya abunasın belsendiriń — barlıq talabanlardıń tolıq atı-jóni, telefon, Telegram, email, PDF hújjeti hám chat dárhal ashıladı.",
    buyBtn: "🔓 Abuna satıp alıw (14 900 sum)",
    stageLabel: "Basqısh:",
    likeTitle: "Talabanǵa like basıw onıń reytingine +1 bonus qosadı",
    likeLabel: "Unadı",
    chatLocked: "Chat (Abuna menen)",
    chatOpen: "Jazısıw",
    chatStart: "Chat baslaw",
    modalTitle: "Kompaniya abunası — Tarifti tańlań",
    modalDesc: "Tarifti tańlap chek súwretin jiberiń. Admin tastıyıqlawı menen barlıq talabanlardıń kontaktleri, PDF hújjetleri hám chat dárhal ashıladı.",
  },
  uz: {
    stages: [
      { value: "NEW" as CandidateStageType, label: "Yangi" },
      { value: "REVIEWING" as CandidateStageType, label: "Ko'rib chiqilmoqda" },
      { value: "LIKED" as CandidateStageType, label: "Yoqdi" },
      { value: "INTERVIEW" as CandidateStageType, label: "Suhbat" },
      { value: "ACCEPTED" as CandidateStageType, label: "Qabul qilindi" },
      { value: "REJECTED" as CandidateStageType, label: "Rad etildi" },
    ],
    lockedTitle: "Nomzod kontaktlari va PDF rezyumesi qulflangan",
    lockedDesc: "Kompaniya Obunasini faollashtiring — barcha nomzodlarning to'liq ismi, telefon raqami, Telegram, emaili, PDF hujjati va chat darhol ochiladi.",
    buyBtn: "🔓 Obuna sotib olish (14 900 so'm)",
    stageLabel: "Bosqich:",
    likeTitle: "Nomzodga like bosish uning reytingiga +1 bonus qo'shadi",
    likeLabel: "Yoqdi",
    chatLocked: "Chat (Obuna bilan)",
    chatOpen: "Yozishish",
    chatStart: "Chat boshlash",
    modalTitle: "Kompaniya Obunasi — Tarifni tanlang",
    modalDesc: "Tarifni tanlab chek rasmini yuboring. Admin tasdiqlagach barcha nomzodlarning kontaktlari, PDF hujjatlari va chat darhol ochiladi.",
  },
  ru: {
    stages: [
      { value: "NEW" as CandidateStageType, label: "Новый" },
      { value: "REVIEWING" as CandidateStageType, label: "На рассмотрении" },
      { value: "LIKED" as CandidateStageType, label: "Понравился" },
      { value: "INTERVIEW" as CandidateStageType, label: "Интервью" },
      { value: "ACCEPTED" as CandidateStageType, label: "Принят" },
      { value: "REJECTED" as CandidateStageType, label: "Отклонён" },
    ],
    lockedTitle: "Контакты кандидата и PDF-резюме скрыты",
    lockedDesc: "Активируйте подписку компании — ФИО, телефон, Telegram, email, PDF и чат всех кандидатов откроются сразу.",
    buyBtn: "🔓 Оформить подписку (14 900 сум)",
    stageLabel: "Этап:",
    likeTitle: "Лайк добавляет +1 к рейтингу кандидата",
    likeLabel: "Нравится",
    chatLocked: "Чат (по подписке)",
    chatOpen: "Написать",
    chatStart: "Начать чат",
    modalTitle: "Подписка компании — Выберите тариф",
    modalDesc: "Выберите тариф и загрузите чек. После подтверждения администратором контакты, PDF и чат откроются сразу.",
  },
  en: {
    stages: [
      { value: "NEW" as CandidateStageType, label: "New" },
      { value: "REVIEWING" as CandidateStageType, label: "Reviewing" },
      { value: "LIKED" as CandidateStageType, label: "Liked" },
      { value: "INTERVIEW" as CandidateStageType, label: "Interview" },
      { value: "ACCEPTED" as CandidateStageType, label: "Accepted" },
      { value: "REJECTED" as CandidateStageType, label: "Rejected" },
    ],
    lockedTitle: "Candidate contacts and PDF resume are locked",
    lockedDesc: "Activate a company subscription to unlock full names, phone numbers, Telegram, email, PDF resumes, and chat.",
    buyBtn: "🔓 Get Subscription (14,900 UZS)",
    stageLabel: "Stage:",
    likeTitle: "Liking a candidate adds +1 bonus to their rating",
    likeLabel: "Like",
    chatLocked: "Chat (Subscription)",
    chatOpen: "Message",
    chatStart: "Start chat",
    modalTitle: "Company Subscription — Choose a Plan",
    modalDesc: "Pick a plan and upload the receipt. Contacts, PDFs, and direct chat unlock once approved.",
  },
} as const;

export function CandidateActions({
  vacancyId,
  cvId,
  initialStage = "NEW",
  initialLikes,
  initialLiked,
  isLocked,
  conversationId,
}: Props) {
  const rawLocale = useLocale();
  const cLang =
    rawLocale === "kk" || rawLocale === "ru" || rawLocale === "en"
      ? rawLocale
      : "uz";
  const ca = CA_COPY[cLang];
  const STAGES = ca.stages;
  const [stage, setStage] = useState<CandidateStageType>(initialStage);
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(initialLiked);
  const [updatingStage, setUpdatingStage] = useState(false);
  const [togglingLike, setTogglingLike] = useState(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleStageChange(newStage: CandidateStageType) {
    const prevStage = stage;
    setUpdatingStage(true);
    setActionError(null);
    setStage(newStage);
    try {
      const res = await postJson(
        `/api/vacancies/${vacancyId}/candidates/${cvId}/stage`,
        { stage: newStage },
      );
      if (!res.ok) {
        setStage(prevStage);
        setActionError("Bosqichni saqlab bo'lmadi. Qayta urinib ko'ring.");
      }
    } catch (err) {
      console.error(err);
      setStage(prevStage);
      setActionError("Tarmoq xatosi. Bosqich saqlanmadi.");
    } finally {
      setUpdatingStage(false);
    }
  }

  async function handleLike() {
    if (togglingLike) return;
    setTogglingLike(true);
    setActionError(null);
    try {
      const res = await postJson<{ liked: boolean; totalLikes: number }>(
        `/api/candidates/${cvId}/like`,
        {},
      );
      if (res.ok) {
        setLiked(res.data.liked);
        setLikes(res.data.totalLikes);
      } else {
        setActionError("Amalni bajarib bo'lmadi.");
      }
    } catch (err) {
      console.error(err);
      setActionError("Tarmoq xatosi.");
    } finally {
      setTogglingLike(false);
    }
  }

  return (
    <div className="space-y-4">
      {actionError ? (
        <div className="border-red-500/30 bg-red-500/10 text-red-700 rounded-xl border px-3.5 py-2 text-xs font-semibold dark:text-red-300">
          {actionError}
        </div>
      ) : null}
      {/* Subscription Locked Banner (Variant 1) */}
      {isLocked && (
        <div className="border-primary/35 rounded-3xl border bg-gradient-to-br from-[#100c0a] via-[#191310] to-[#2f1f17] p-5 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xl">{"🔒"}</span>
                <h4 className="font-black text-white">{ca.lockedTitle}</h4>
              </div>
              <p className="text-xs leading-relaxed text-white/80 sm:text-sm">
                {ca.lockedDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUnlockModal(true)}
              className="cursor-pointer rounded-2xl bg-gradient-to-r from-[#ff7a29] to-[#f05a12] px-5 py-2.5 text-xs font-black text-white shadow-lg transition-all hover:brightness-110 sm:text-sm"
            >
              {ca.buyBtn}
            </button>
          </div>
        </div>
      )}

      {/* Action bar: Stage, Like, Chat */}
      <div className="border-border bg-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* HeadHunter Stage Selector */}
          <div className="flex items-center gap-2">
            <span className="text-muted text-xs font-semibold tracking-wider uppercase">
              {ca.stageLabel}
            </span>
            <select
              value={stage}
              disabled={updatingStage}
              onChange={(e) =>
                handleStageChange(e.target.value as CandidateStageType)
              }
              className="border-border focus:border-brand bg-surface rounded-lg border px-3 py-1.5 text-sm font-medium outline-none focus:ring-2"
            >
              {STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Like button with rating bonus */}
          <button
            type="button"
            onClick={handleLike}
            disabled={togglingLike}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
              liked
                ? "border-red-500/30 bg-danger-soft text-danger"
                : "border-line bg-card text-text hover:bg-card-cool"
            }`}
            title={ca.likeTitle}
          >
            <span>{liked ? "❤️" : "🤍"}</span>
            <span>{likes}</span>
            <span className="hidden sm:inline">{ca.likeLabel}</span>
          </button>
        </div>

        {/* Chat link (gated behind subscription when locked) */}
        <div className="flex items-center gap-2">
          {isLocked ? (
            <button
              type="button"
              onClick={() => setShowUnlockModal(true)}
              className="border-primary/40 bg-primary-soft text-primary-text hover:bg-primary/20 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-4 py-1.5 text-sm font-semibold transition-colors"
            >
              <span>{"🔒"}</span>
              <span>{ca.chatLocked}</span>
            </button>
          ) : conversationId ? (
            <Link
              href={`/chat?id=${conversationId}`}
              className="border-primary/40 bg-primary-soft text-primary-text hover:bg-primary/20 inline-flex items-center gap-1.5 rounded-lg border px-4 py-1.5 text-sm font-semibold transition-colors"
            >
              <span>{"💬"}</span>
              <span>{ca.chatOpen}</span>
            </Link>
          ) : (
            <Link
              href={`/chat?vacancyId=${vacancyId}&cvId=${cvId}`}
              className="border-primary/40 bg-primary-soft text-primary-text hover:bg-primary/20 inline-flex items-center gap-1.5 rounded-lg border px-4 py-1.5 text-sm font-semibold transition-colors"
            >
              <span>{"💬"}</span>
              <span>{ca.chatStart}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Subscription Plans Modal */}
      {showUnlockModal && (
        <div
          className="ds-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowUnlockModal(false);
          }}
        >
          <div className="ds-modal-panel bg-card border-line shadow-float max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl border p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-text text-lg font-black">
                  {ca.modalTitle}
                </h3>
                <p className="text-subtle mt-1 text-xs leading-relaxed">
                  {ca.modalDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUnlockModal(false)}
                className="text-subtle hover:text-text cursor-pointer text-xl font-bold"
              >
                {"✕"}
              </button>
            </div>

            <CompanySubscriptionPlans
              vacancyId={vacancyId}
              cvId={cvId}
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
}
