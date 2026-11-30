"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/backend/client/api";
import { CompanySubscriptionPlans } from "@/frontend/components/company/company-subscription-plans";
import { SparkIcon } from "@/frontend/components/icons";

type Props = {
  hasActiveAbuna: boolean;
  subscriptionUntilLabel?: string | null;
  mukammalCount: number;
  openCount: number;
};

const COPY = {
  kk: {
    aiTag: "AI CV Analizator",
    activeUntil: (d: string) => `Belsendi abuna (${d} shekem)`,
    activePlain: "Belsendi abuna",
    inactiveTag: "🔒 Abuna belsendi emes — Teaser rejimi",
    activeTitle: "Barlıq talabanlardıń kontaktleri, PDF rezyumeleri hám AI saralaw siz ushın ashıq",
    inactiveTitle: "Talabanlardıń telefon, Telegram, email hám PDF CVlerin kóriw ushın abuna alıń",
    activeDesc: "Belsendi abunańız benen barlıq CVlerdiń tolıq atı-jóni, telefon, Telegram, email hám PDF hújjetlerin sheksiz kóriw hám júklep alıw múmkin.",
    inactiveDesc: "Házir siz barlıq talabanlardıń qánigeligi, kónlikpeleri, aymaǵı hám AI bahasın (%) kórip tursız. Abuna satıp alıwıńız benen (14 900 sum) barlıq kontaktler, PDF júklew hám chat dárhal ashıladı.",
    mukammalStat: (n: number) => `🌟 Múkammal CV (80–100%): ${n}`,
    totalStat: (n: number) => `📄 Jámi talabanlar: ${n}`,
    scanning: "AI CVlerdi oqımaqta...",
    scanBtn: "AI menen CVlerdi qayta oqıw",
    scanDone: (ev: number, mk: number) => `AI ${ev} CVdi oqıp shıqtı: ${mk} Múkammal CV (80–100%) anıqlandı.`,
    extendBtn: "✨ Abunanı uzaytırıw",
    buyBtn: "🔓 Abuna satıp alıw (14 900 sum)",
    modalTitle: "Kompaniya abunası — Tarifti tańlań",
    modalDesc: "Tarifti tańlap tólem chekin jiberiń. Admin tastıyıqlawı menen barlıq talabanlardıń kontaktleri, PDF rezyumeleri hám chat dárhal ashıladı.",
  },
  uz: {
    aiTag: "AI CV Analizator",
    activeUntil: (d: string) => `Faol Obuna (${d} gacha)`,
    activePlain: "Faol Obuna",
    inactiveTag: "🔒 Obuna faol emas — Teaser rejimi",
    activeTitle: "Barcha nomzodlarning kontaktlari, PDF rezyumelari va AI saralash siz uchun ochiq",
    inactiveTitle: "Nomzodlarning telefon, Telegram, email va PDF CV larini ko'rish uchun Obuna oling",
    activeDesc: "Faol obunangiz bilan barcha CV larning to'liq ismi, telefon raqami, Telegram, emaili va PDF hujjatlarini cheksiz ko'rishingiz hamda yuklab olishingiz mumkin.",
    inactiveDesc: "Hozir siz barcha nomzodlarning mutaxassisligi, ko'nikmalari, hududi va AI bahosini (%) ko'rib turibsiz. Obuna sotib olishingiz bilan (14 900 so'm) barcha kontaktlar, PDF yuklash va chat darhol ochiladi.",
    mukammalStat: (n: number) => `🌟 Mukammal CV (80–100%): ${n} ta`,
    totalStat: (n: number) => `📄 Jami nomzodlar: ${n} ta`,
    scanning: "AI CV larni o'qimoqda...",
    scanBtn: "AI bilan CV larni qayta o'qish",
    scanDone: (ev: number, mk: number) => `AI ${ev} ta CV ni o'qib chiqdi: ${mk} ta Mukammal CV (80–100%) aniqlandi.`,
    extendBtn: "✨ Obunani uzaytirish",
    buyBtn: "🔓 Obuna sotib olish (14 900 so'm)",
    modalTitle: "Kompaniya Obunasi — Tarifni tanlang",
    modalDesc: "Tarifni tanlab to'lov chekini yuboring. Admin «Qabul qilindi» tugmasini bosishi bilan barcha nomzodlarning kontaktlari, PDF rezyumelari va chat darhol ochiladi.",
  },
  ru: {
    aiTag: "AI CV Анализатор",
    activeUntil: (d: string) => `Активная подписка (до ${d})`,
    activePlain: "Активная подписка",
    inactiveTag: "🔒 Подписка не активна — Ознакомительный режим",
    activeTitle: "Контакты всех кандидатов, PDF-резюме и AI-подбор открыты для вас",
    inactiveTitle: "Оформите подписку для доступа к телефонам, Telegram, email и PDF-резюме кандидатов",
    activeDesc: "С активной подпиской вы можете без ограничений просматривать ФИО, контакты и скачивать PDF-резюме всех кандидатов.",
    inactiveDesc: "Сейчас видны специализация, навыки, регион и AI-оценка (%). После оформления подписки (от 14 900 сум) сразу откроются все контакты, PDF и чат.",
    mukammalStat: (n: number) => `🌟 Отличные CV (80–100%): ${n}`,
    totalStat: (n: number) => `📄 Всего кандидатов: ${n}`,
    scanning: "AI анализирует резюме...",
    scanBtn: "Перепроверить резюме через AI",
    scanDone: (ev: number, mk: number) => `AI проверил ${ev} резюме: найдено ${mk} отличных CV (80–100%).`,
    extendBtn: "✨ Продлить подписку",
    buyBtn: "🔓 Оформить подписку (14 900 сум)",
    modalTitle: "Подписка компании — Выберите тариф",
    modalDesc: "Выберите тариф и отправьте чек оплаты. После подтверждения администратором все контакты, PDF и чат откроются мгновенно.",
  },
  en: {
    aiTag: "AI CV Analyzer",
    activeUntil: (d: string) => `Active Plan (until ${d})`,
    activePlain: "Active Plan",
    inactiveTag: "🔒 No active plan — Preview mode",
    activeTitle: "All candidate contacts, PDF resumes, and AI matching are unlocked",
    inactiveTitle: "Subscribe to unlock phone numbers, Telegram, email, and PDF resumes",
    activeDesc: "With an active subscription you have unlimited access to full candidate names, contacts, PDF downloads, and chat.",
    inactiveDesc: "You currently see specialties, skills, regions, and AI scores (%). Subscribe (from 14,900 UZS) to instantly unlock contacts, PDFs, and chat.",
    mukammalStat: (n: number) => `🌟 Top CVs (80–100%): ${n}`,
    totalStat: (n: number) => `📄 Total candidates: ${n}`,
    scanning: "AI is scanning CVs...",
    scanBtn: "Re-scan CVs with AI",
    scanDone: (ev: number, mk: number) => `AI evaluated ${ev} CVs: ${mk} Top CVs (80–100%) found.`,
    extendBtn: "✨ Extend Subscription",
    buyBtn: "🔓 Get Subscription (14,900 UZS)",
    modalTitle: "Company Subscription — Choose a Plan",
    modalDesc: "Pick a plan and upload your payment receipt. All candidate contacts, PDF resumes, and chat unlock upon admin approval.",
  },
} as const;

export function StudentsSubscriptionBar({
  hasActiveAbuna,
  subscriptionUntilLabel,
  mukammalCount,
  openCount,
}: Props) {
  const router = useRouter();
  const locale = useLocale();
  const lang =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const t = COPY[lang];

  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [showAbunaModal, setShowAbunaModal] = useState(false);

  async function handleAiScan() {
    if (scanning) return;
    setScanning(true);
    setScanMessage(null);
    const res = await postJson<{
      ok: boolean;
      mode: "ai" | "smart";
      evaluatedCount: number;
      mukammalCount: number;
    }>("/api/company/students/ai-scan", {
      run: true,
      locale,
    });
    setScanning(false);
    if (res.ok) {
      setScanMessage(t.scanDone(res.data.evaluatedCount, res.data.mukammalCount));
      router.refresh();
    }
  }

  const totalCount = mukammalCount + openCount;
  const subBadgeText = subscriptionUntilLabel
    ? t.activeUntil(subscriptionUntilLabel)
    : t.activePlain;
  const mukammalStatLabel = t.mukammalStat(mukammalCount);
  const totalStatLabel = t.totalStat(totalCount);

  return (
    <div className="space-y-4">
      <div
        className={`relative overflow-hidden rounded-3xl border p-5 backdrop-blur-xl sm:p-6 ${
          hasActiveAbuna
            ? "border-primary/30 bg-primary-soft/60"
            : "border-primary/35 bg-gradient-to-br from-[#100c0a] via-[#191310] to-[#2f1f17] text-white shadow-[0_20px_50px_-15px_rgba(16,12,10,0.55)]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff7a29] to-[#f05a12] px-3 py-1 text-xs font-extrabold text-white">
                <SparkIcon size={13} />
                {t.aiTag}
              </span>
              {hasActiveAbuna ? (
                <span className="border-primary/35 bg-primary/12 text-primary-text rounded-full border px-3 py-1 text-xs font-extrabold">
                  {subBadgeText}
                </span>
              ) : (
                <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-xs font-extrabold text-amber-300">
                  {t.inactiveTag}
                </span>
              )}
            </div>

            <h2
              className={`text-base font-extrabold sm:text-lg ${
                hasActiveAbuna ? "text-text" : "text-white"
              }`}
            >
              {hasActiveAbuna ? t.activeTitle : t.inactiveTitle}
            </h2>

            <p
              className={`text-xs leading-relaxed sm:text-sm ${
                hasActiveAbuna ? "text-subtle" : "text-white/80"
              }`}
            >
              {hasActiveAbuna ? t.activeDesc : t.inactiveDesc}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-bold">
              <span
                className={`rounded-xl border px-3 py-1 ${
                  hasActiveAbuna
                    ? "border-primary/30 bg-primary-soft text-primary-text"
                    : "border-[#ff8a3d]/35 bg-white/10 text-[#ffd4b0]"
                }`}
              >
                {mukammalStatLabel}
              </span>
              <span
                className={`rounded-xl border px-3 py-1 ${
                  hasActiveAbuna
                    ? "border-line bg-canvas text-text"
                    : "border-white/15 bg-white/5 text-white/90"
                }`}
              >
                {totalStatLabel}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleAiScan}
              disabled={scanning}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-extrabold transition-all active:scale-[0.98] disabled:opacity-60 ${
                hasActiveAbuna
                  ? "border-line bg-canvas text-text hover:border-primary"
                  : "border-white/20 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <SparkIcon
                size={15}
                className={hasActiveAbuna ? "text-primary" : "text-[#ff944d]"}
              />
              {scanning ? t.scanning : t.scanBtn}
            </button>

            <button
              type="button"
              onClick={() => setShowAbunaModal(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff7a29] to-[#f05a12] px-5 py-2.5 text-xs font-black text-white shadow-lg transition-all hover:brightness-110 active:scale-[0.98]"
            >
              {hasActiveAbuna ? t.extendBtn : t.buyBtn}
            </button>
          </div>
        </div>

        {scanMessage ? (
          <p
            className={`mt-3 text-xs font-bold ${
              hasActiveAbuna ? "text-primary-text" : "text-[#ffb07a]"
            }`}
          >
            {scanMessage}
          </p>
        ) : null}
      </div>

      {showAbunaModal ? (
        <div
          className="ds-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAbunaModal(false);
          }}
        >
          <div className="ds-modal-panel border-line bg-card shadow-float max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl border p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-text text-lg font-black sm:text-xl">
                  {t.modalTitle}
                </h3>
                <p className="text-subtle mt-1 text-xs leading-relaxed">
                  {t.modalDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAbunaModal(false)}
                className="text-subtle hover:text-text cursor-pointer text-xl font-bold"
              >
                {"✕"}
              </button>
            </div>

            <CompanySubscriptionPlans compact />
          </div>
        </div>
      ) : null}
    </div>
  );
}
