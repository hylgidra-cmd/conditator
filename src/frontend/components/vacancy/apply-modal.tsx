"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { postJson } from "@/backend/client/api";
import { formatDate } from "@/backend/format-date";
import { ManualCardPaymentBox } from "@/frontend/components/payment/manual-card-payment";
import { useRouter } from "next/navigation";
import { Link } from "@/i18n/navigation";

type Lang = "kk" | "uz" | "ru" | "en";

const COPY: Record<
  Lang,
  {
    statuses: Record<string, string>;
    errors: Record<string, string>;
    pickCvError: string;
    submitError: string;
    genericError: string;
    reviewing: string;
    sentTitle: string;
    statusPrefix: string;
    goToChat: string;
    waitCompany: string;
    noCvTitle: string;
    noCvDesc: string;
    createCvBtn: string;
    cvPayTitle: string;
    cvPayDesc: string;
    passPayTitle: string;
    passPayDesc: string;
    applyBtn: string;
    passActivePrefix: string;
    passActiveSuffix: string;
    modalTitle: string;
    modalDesc: string;
    selectCvLabel: string;
    defaultCvTitle: string;
    noteLabel: string;
    notePlaceholder: string;
    cancel: string;
    sending: string;
    send: string;
  }
> = {
  kk: {
    statuses: {
      SUBMITTED: "Jiberilgen",
      VIEWED: "Kórilgen",
      INTERESTED: "Qızıǵıwshılıq bildirildi",
      ACCEPTED: "Qabıl etildi",
      REJECTED: "Biykar etildi",
    },
    errors: {
      ALREADY_APPLIED: "Siz bul vakansiyaǵa álleqashan arza jibergensiz.",
      APPLY_PASS_REQUIRED: "Arza jiberiw ushın 7 kúnlik ruxsatnama (5 000 sum) kerek.",
      CV_PAYMENT_REQUIRED: "Aldın bul rezyumeni belsendiriw tólemin (5 000 sum) ámelge asırıń.",
      INVALID_OR_UNSAVED_CV: "Tańlanǵan rezyume saqlanbaǵan yamasa tabılmadı.",
      VACANCY_INACTIVE_OR_EXPIRED: "Bul vakansiya jabılǵan yamasa múddeti tawsılǵan.",
      VACANCY_NOT_FOUND: "Vakansiya tabılmadı.",
      RATE_LIMITED: "Júdá kóp soraw jiberildi. Biraz kútip qayta urınıp kóriń.",
      UNAUTHORIZED: "Qayta akkauntıńızǵa kiriń.",
      FORBIDDEN: "Tek student akkauntı menen arza jiberiwge boladı.",
      NETWORK: "Internet baylanısın tekserip qayta urınıp kóriń.",
    },
    pickCvError: "Ótinish, rezyumeni tańlań",
    submitError: "Arza jiberiwde qátelik júz berdi",
    genericError: "Qátelik júz berdi",
    reviewing: "Kórip shıǵılmaqta",
    sentTitle: "Arza jiberilgen",
    statusPrefix: "Jaǵdayı:",
    goToChat: "Sáwbetke ótiw 💬",
    waitCompany: "Kompaniya CVińizdi kórip shıqqannan soń sáwbet ashıladı",
    noCvTitle: "Rezyume joq",
    noCvDesc: "Bul vakansiyaǵa arza jiberiw ushın aldın rezyume jaratıń.",
    createCvBtn: "Rezyume jaratıw ✨",
    cvPayTitle: "🔒 Aldın CVdi belsendiriw tólemi kerek (5 000 sum)",
    cvPayDesc: "Rezyumeńiz jaratılǵan, biraq onnan paydalanıw hám vakansiyalarǵa arza jiberiw ushın 5 000 sum tólem qılıp chek súwretin jiberiń.",
    passPayTitle: "🔒 Arza jiberiw ushın 5 000 sum tólem kerek (7 kúnlik ruxsat)",
    passPayDesc: "Vakansiyalarǵa arza tapsırıw ushın 5 000 sum ótkeriń hám tólem cheki súwretin júkleń.",
    applyBtn: "Arza jiberiw (Rezyumeni jiberiw) 🚀",
    passActivePrefix: "✅ Ruxsat belsendi:",
    passActiveSuffix: "shekem",
    modalTitle: "Vakansiyaǵa arza tapsırıw",
    modalDesc: "Rezyumeńiz hám qısqa xabarıńız tuwrıdan-tuwrı jumıs beriwshiniń kabinetine jiberiledi.",
    selectCvLabel: "Qaysı rezyumeńizdi jiberesiz?",
    defaultCvTitle: "Meniń rezyumem",
    noteLabel: "Xabar (Qosımsha maǵlıwmat):",
    notePlaceholder: "Assalawma áleykum! Vakansiya talapları menen tanısıp shıqtım hám komandańızǵa qosılıwdan quwanıshlıman...",
    cancel: "Biykar etiw",
    sending: "Jiberilmekte…",
    send: "Jiberiw",
  },
  uz: {
    statuses: {
      SUBMITTED: "Yuborilgan",
      VIEWED: "Ko'rilgan",
      INTERESTED: "Qiziqish bildirildi",
      ACCEPTED: "Qabul qilindi",
      REJECTED: "Rad etildi",
    },
    errors: {
      ALREADY_APPLIED: "Siz bu vakansiyaga allaqachon ariza yuborgansiz.",
      APPLY_PASS_REQUIRED: "Ariza yuborish uchun 7 kunlik ruxsatnoma (5 000 so'm) kerak.",
      CV_PAYMENT_REQUIRED: "Avval ushbu rezyumeni faollashtirish to'lovini (5 000 so'm) bajaring.",
      INVALID_OR_UNSAVED_CV: "Tanlangan rezyume saqlanmagan yoki topilmadi.",
      VACANCY_INACTIVE_OR_EXPIRED: "Ushbu vakansiya yopilgan yoki muddati tugagan.",
      VACANCY_NOT_FOUND: "Vakansiya topilmadi.",
      RATE_LIMITED: "Juda ko'p so'rov yuborildi. Biroz kutib qayta urinib ko'ring.",
      UNAUTHORIZED: "Iltimos, akkauntingizga qayta kiring.",
      FORBIDDEN: "Faqat talaba akkaunti orqali ariza yuborish mumkin.",
      NETWORK: "Internet aloqasini tekshirib qayta urinib ko'ring.",
    },
    pickCvError: "Iltimos, rezyumeni tanlang",
    submitError: "Ariza yuborishda xatolik yuz berdi",
    genericError: "Xatolik yuz berdi",
    reviewing: "Ko'rib chiqilmoqda",
    sentTitle: "Ariza yuborilgan",
    statusPrefix: "Holat:",
    goToChat: "Suhbatga o'tish 💬",
    waitCompany: "Kompaniya CV ingizni ko'rib chiqqach suhbat ochiladi",
    noCvTitle: "Rezyume mavjud emas",
    noCvDesc: "Ushbu vakansiyaga ariza yuborish uchun avval rezyume yarating.",
    createCvBtn: "Rezyume yaratish ✨",
    cvPayTitle: "🔒 Avval CV ni faollashtirish to'lovi kerak (5 000 so'm)",
    cvPayDesc: "Rezyumengiz yaratilgan, lekin undan foydalanish va vakansiyalarga ariza yuborish uchun 5 000 so'm to'lov qilib chek rasmini yuboring.",
    passPayTitle: "🔒 Ariza yuborish uchun oldindan 5 000 so'm to'lov kerak (7 kunlik ruxsat)",
    passPayDesc: "Vakansiyalarga ariza topshirish uchun oldindan 5 000 so'm o'tkazing va to'lov cheki rasmini yuklang.",
    applyBtn: "Ariza yuborish (Rezyumeni jo'natish) 🚀",
    passActivePrefix: "✅ Ruxsat faol:",
    passActiveSuffix: "gacha",
    modalTitle: "Vakansiyaga ariza topshirish",
    modalDesc: "Rezyumeyingiz va qisqa xabaringiz to'g'ridan-to'g'ri ish beruvchining shaxsiy kabinetiga yuboriladi.",
    selectCvLabel: "Qaysi rezyumeyingizni yuborasiz?",
    defaultCvTitle: "Mening rezyumem",
    noteLabel: "Xabar (Qo'shimcha ma'lumot):",
    notePlaceholder: "Assalomu alaykum! Vakansiya talablari bilan tanishib chiqdim va jamoangizga qo'shilishdan mamnun bo'laman...",
    cancel: "Bekor qilish",
    sending: "Yuborilmoqda…",
    send: "Yuborish",
  },
  ru: {
    statuses: {
      SUBMITTED: "Отправлено",
      VIEWED: "Просмотрено",
      INTERESTED: "Проявлен интерес",
      ACCEPTED: "Принято",
      REJECTED: "Отклонено",
    },
    errors: {
      ALREADY_APPLIED: "Вы уже откликнулись на эту вакансию.",
      APPLY_PASS_REQUIRED: "Для отклика нужен 7-дневный доступ (5 000 сум).",
      CV_PAYMENT_REQUIRED: "Сначала активируйте выбранное резюме (5 000 сум).",
      INVALID_OR_UNSAVED_CV: "Выбранное резюме не сохранено или не найдено.",
      VACANCY_INACTIVE_OR_EXPIRED: "Эта вакансия закрыта или срок её действия истёк.",
      VACANCY_NOT_FOUND: "Вакансия не найдена.",
      RATE_LIMITED: "Слишком много запросов. Подождите немного и попробуйте снова.",
      UNAUTHORIZED: "Пожалуйста, войдите в аккаунт снова.",
      FORBIDDEN: "Откликаться могут только аккаунты студентов.",
      NETWORK: "Проверьте интернет-соединение и попробуйте снова.",
    },
    pickCvError: "Пожалуйста, выберите резюме",
    submitError: "Ошибка при отправке отклика",
    genericError: "Произошла ошибка",
    reviewing: "На рассмотрении",
    sentTitle: "Отклик отправлен",
    statusPrefix: "Статус:",
    goToChat: "Перейти в чат 💬",
    waitCompany: "Чат откроется после того, как компания просмотрит ваше резюме",
    noCvTitle: "Резюме отсутствует",
    noCvDesc: "Чтобы откликнуться на эту вакансию, сначала создайте резюме.",
    createCvBtn: "Создать резюме ✨",
    cvPayTitle: "🔒 Требуется активация резюме (5 000 сум)",
    cvPayDesc: "Ваше резюме создано, но для отклика на вакансии оплатите 5 000 сум и загрузите чек.",
    passPayTitle: "🔒 Требуется 7-дневный доступ для откликов (5 000 сум)",
    passPayDesc: "Переведите 5 000 сум и загрузите скриншот чека, чтобы отправлять отклики.",
    applyBtn: "Откликнуться (Отправить резюме) 🚀",
    passActivePrefix: "✅ Доступ активен до",
    passActiveSuffix: "",
    modalTitle: "Отклик на вакансию",
    modalDesc: "Ваше резюме и сопроводительное сообщение будут отправлены напрямую работодателю.",
    selectCvLabel: "Какое резюме отправить?",
    defaultCvTitle: "Моё резюме",
    noteLabel: "Сообщение (дополнительно):",
    notePlaceholder: "Здравствуйте! Ознакомился с требованиями вакансии и буду рад присоединиться к вашей команде...",
    cancel: "Отмена",
    sending: "Отправка…",
    send: "Отправить",
  },
  en: {
    statuses: {
      SUBMITTED: "Submitted",
      VIEWED: "Viewed",
      INTERESTED: "Interested",
      ACCEPTED: "Accepted",
      REJECTED: "Rejected",
    },
    errors: {
      ALREADY_APPLIED: "You have already applied to this vacancy.",
      APPLY_PASS_REQUIRED: "A 7-day application pass (5,000 UZS) is required to apply.",
      CV_PAYMENT_REQUIRED: "Please activate this resume first (5,000 UZS).",
      INVALID_OR_UNSAVED_CV: "Selected resume is unsaved or not found.",
      VACANCY_INACTIVE_OR_EXPIRED: "This vacancy is closed or has expired.",
      VACANCY_NOT_FOUND: "Vacancy not found.",
      RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
      UNAUTHORIZED: "Please sign in to your account again.",
      FORBIDDEN: "Only student accounts can apply for vacancies.",
      NETWORK: "Please check your internet connection and try again.",
    },
    pickCvError: "Please select a resume",
    submitError: "Failed to submit application",
    genericError: "An error occurred",
    reviewing: "Under review",
    sentTitle: "Application sent",
    statusPrefix: "Status:",
    goToChat: "Open chat 💬",
    waitCompany: "Chat will open once the company reviews your CV",
    noCvTitle: "No resume yet",
    noCvDesc: "Create a resume first before applying to this vacancy.",
    createCvBtn: "Create Resume ✨",
    cvPayTitle: "🔒 Resume activation required (5,000 UZS)",
    cvPayDesc: "Your resume is saved. Complete the 5,000 UZS activation and upload the receipt to apply.",
    passPayTitle: "🔒 7-day application pass required (5,000 UZS)",
    passPayDesc: "Transfer 5,000 UZS and upload your receipt to submit applications.",
    applyBtn: "Apply now (Send Resume) 🚀",
    passActivePrefix: "✅ Pass active until",
    passActiveSuffix: "",
    modalTitle: "Apply for Vacancy",
    modalDesc: "Your resume and short message will be sent directly to the employer's dashboard.",
    selectCvLabel: "Which resume would you like to send?",
    defaultCvTitle: "My Resume",
    noteLabel: "Message (Optional):",
    notePlaceholder: "Hello! I reviewed the job requirements and would be excited to join your team...",
    cancel: "Cancel",
    sending: "Sending…",
    send: "Send",
  },
};

type Props = {
  vacancyId: string;
  studentCvs: {
    id: string;
    title: string;
    savedAt: string | null;
    isPaid?: boolean;
  }[];
  alreadyApplied: boolean;
  applicationStatus?: string | null;
  conversationId?: string | null;
  canApply: boolean;
  hasActivePass: boolean;
  freeTrialAvailable: boolean;
  applyPassUntil?: string | null;
};

export function ApplyModal({
  vacancyId,
  studentCvs,
  alreadyApplied,
  applicationStatus,
  conversationId,
  canApply,
  hasActivePass,
  applyPassUntil,
}: Props) {
  const rawLocale = useLocale();
  const lang: Lang =
    rawLocale === "kk" || rawLocale === "ru" || rawLocale === "en"
      ? rawLocale
      : "uz";
  const t = COPY[lang];

  const router = useRouter();
  const paidCvs = studentCvs.filter((c) => c.isPaid !== false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCvId, setSelectedCvId] = useState(
    paidCvs[0]?.id || studentCvs[0]?.id || "",
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState(alreadyApplied);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCvId) {
      setError(t.pickCvError);
      return;
    }

    setSubmitting(true);
    setError(undefined);

    try {
      const res = await postJson<{ ok: boolean }>(
        `/api/vacancies/${vacancyId}/apply`,
        {
          cvId: selectedCvId,
          note: note.trim() || undefined,
        },
      );

      if (res.ok) {
        setSuccess(true);
        setIsOpen(false);
        router.refresh();
      } else {
        setError((res.error && t.errors[res.error]) || t.submitError);
      }
    } catch (err: unknown) {
      const errorObj = err as { message?: string };
      setError(errorObj?.message || t.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    const statusLabel =
      (applicationStatus && t.statuses[applicationStatus]) || t.reviewing;
    return (
      <div className="border-line bg-card/90 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-xl">✅</span>
          <div>
            <h4 className="text-success font-bold">{t.sentTitle}</h4>
            <p className="text-subtle text-xs">
              {t.statusPrefix} {statusLabel}
            </p>
          </div>
        </div>
        {conversationId ? (
          <Link
            href={`/chat?id=${conversationId}`}
            className="bg-primary text-on-primary rounded-xl px-4 py-2 text-sm font-semibold transition-colors hover:opacity-95"
          >
            {t.goToChat}
          </Link>
        ) : (
          <span className="text-subtle text-xs font-medium">{t.waitCompany}</span>
        )}
      </div>
    );
  }

  if (studentCvs.length === 0) {
    return (
      <div className="border-line bg-card/90 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm">
        <div>
          <h4 className="text-text font-bold">{t.noCvTitle}</h4>
          <p className="text-subtle text-xs">{t.noCvDesc}</p>
        </div>
        <Link
          href="/student/cv"
          className="bg-primary text-on-primary rounded-xl px-4 py-2 text-sm font-semibold transition-colors hover:opacity-95"
        >
          {t.createCvBtn}
        </Link>
      </div>
    );
  }

  if (paidCvs.length === 0) {
    const unpaidCvId = studentCvs[0]?.id;
    return (
      <div className="border-primary/35 bg-card rounded-3xl border p-5 shadow-md">
        <ManualCardPaymentBox
          purpose="CV_CREATION"
          amountUzs={5000}
          cvId={unpaidCvId}
          title={t.cvPayTitle}
          description={t.cvPayDesc}
        />
      </div>
    );
  }

  if (!canApply) {
    return (
      <div className="border-primary/35 bg-card rounded-3xl border p-5 shadow-md">
        <ManualCardPaymentBox
          purpose="WEEKLY_APPLY_PASS"
          amountUzs={5000}
          title={t.passPayTitle}
          description={t.passPayDesc}
        />
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="bg-primary text-on-primary shadow-primary hover:bg-primary-hover w-full rounded-2xl py-3.5 text-base font-bold transition-all sm:w-auto sm:px-8"
        >
          {t.applyBtn}
        </button>
        <span className="text-subtle text-xs font-medium">
          {hasActivePass && applyPassUntil
            ? `${t.passActivePrefix} ${formatDate(applyPassUntil)}${t.passActiveSuffix ? ` ${t.passActiveSuffix}` : ""}`
            : ""}
        </span>
      </div>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="ds-modal-backdrop fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-md"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsOpen(false);
            }}
          >
            <div className="ds-modal-panel bg-card border-line shadow-float relative z-10 my-auto w-full max-w-lg space-y-4 rounded-3xl border p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-text text-xl font-bold">
                    {t.modalTitle}
                  </h3>
                  <p className="text-subtle mt-1 text-xs">{t.modalDesc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="text-subtle hover:text-text cursor-pointer rounded-lg p-1 text-xl leading-none"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-subtle text-xs font-semibold tracking-wider uppercase">
                    {t.selectCvLabel}
                  </label>
                  <select
                    value={selectedCvId}
                    onChange={(e) => setSelectedCvId(e.target.value)}
                    className="border-line focus:border-primary bg-canvas text-text w-full rounded-xl border p-3 text-sm font-medium outline-none focus:ring-2"
                  >
                    {paidCvs.map((cv) => (
                      <option key={cv.id} value={cv.id}>
                        {cv.title || t.defaultCvTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-subtle text-xs font-semibold tracking-wider uppercase">
                    {t.noteLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t.notePlaceholder}
                    className="border-line focus:border-primary bg-canvas text-text w-full rounded-xl border p-3 text-sm outline-none focus:ring-2"
                  />
                </div>

                {error && (
                  <p className="border-red-500/30 bg-danger-soft text-danger rounded-xl border p-3 text-sm font-medium">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="text-subtle hover:bg-card-cool hover:text-text cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition-colors"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-primary text-on-primary shadow-primary hover:bg-primary-hover cursor-pointer rounded-xl px-6 py-2.5 text-sm font-bold disabled:opacity-60"
                  >
                    {submitting ? t.sending : t.send}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
