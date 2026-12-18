"use client";

import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocale } from "next-intl";
import { getJson, postJson } from "@/backend/client/api";
import { formatDateTime } from "@/backend/format-date";
import { COMPANY_SUBSCRIPTION_PLANS } from "@/backend/payment/plans";
import { AdminPaymentRowActions } from "@/frontend/components/admin/payment-actions";
import {
  MessageIcon,
  SearchIcon,
  SendIcon,
} from "@/frontend/components/icons";
import { ManualCardPaymentBox } from "@/frontend/components/payment/manual-card-payment";
import { compressImageForUpload } from "@/frontend/lib/compress-image";
import type { Role } from "@prisma/client";

type Message = {
  id: string;
  senderId: string;
  senderRole: Role;
  text: string;
  fileUrl?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  imageUrl?: string | null;
  createdAt: string;
  readAt?: string | null;
  receiptPaymentStatus?: "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED" | null;
};

type SupportThreadSummary = {
  id: string;
  user: {
    id: string;
    email: string;
    role: Role;
    companyName: string | null;
  };
  messages: Message[];
  updatedAt: string;
};

type ConversationSummary = {
  id: string;
  studentId?: string;
  company: {
    id: string;
    userId?: string;
    name: string | null;
    hasLogo?: boolean;
  };
  vacancy?: { id: string; title: string } | null;
  studentCvId?: string | null;
  studentName?: string | null;
  messages: Message[];
  updatedAt: string;
};

type StudentCvOption = {
  id: string;
  title: string;
  isPaid: boolean;
};

type Props = {
  initialConversations: ConversationSummary[];
  initialSupportThreads?: SupportThreadSummary[];
  currentUserId: string;
  currentUserRole: Role;
  selectedConversationId?: string;
  supportOnly?: boolean;
  studentCvs?: StudentCvOption[];
};

const CHAT_COPY = {
  kk: {
    emptyTitle: "Házirshe sáwbetler joq",
    emptyStudent: "Vakansiyalarǵa arza tapsırǵanıńızda jumıs beriwshiler menen usı jerde sáwbetlesiw múmkin.",
    emptyCompany: "Talabanlar arzaları boyınsha sáwbetler usı bólimde saqlanadı.",
    emptyAdmin: "Paydalanıwshılar hám kompaniyalar múrájatları usı jerde kórinedi.",
    threadsTitle: "Sáwbetler",
    searchPlaceholder: "Izlew...",
    supportTitle: "Qollap-quwatlaw xızmeti",
    companyBadge: "Kompaniya",
    studentBadge: "Student",
    adminSupportBadge: "Admin járdemi",
    candidateFallback: "Talaban",
    userFallback: "Paydalanıwşı",
    supportHint: "Chek súwreti hám sorawlarıńızdı usı jerde jiberiń",
    vacancyPrefix: "Vakansiya:",
    sendReceiptBtn: "💳 Tólem chekin jiberiw",
    sendReceiptBtnFull: "💳 Tólem chekin (súwret) jiberiw",
    reportBtn: "Shaǵım",
    reportTitleTooltip: "Norásmiy háreket boyınsha shaǵım jiberiw",
    emptySupportPrompt: "Sorawıńızdı jazıń, súwret biriktiriń yamasa tólem cheki súwretin jiberiń.",
    emptyDirectPrompt: "Sorawıńız yamasa xabarıńızdı tómende jazıp jiberiń.",
    oneMsgBlockedBanner: "Siz arza hám birinshi xabarıńızdı jiberdińiz. Spamnan qorǵaw qaǵıydasına kóre, kompaniya juwap beriwin kútiń.",
    attachImageTitle: "Súwret biriktiriw",
    waitCompanyPlaceholder: "Kompaniya juwap beriwin kútiń...",
    supportInputPlaceholder: "Xabar jazıń yamasa súwret jiberiń...",
    directInputPlaceholder: "Xabar jazıń...",
    sendBtn: "Jiberiw",
    receiptModalTitle: "💳 Tólem chekin jiberiw",
    receiptStudentDesc: "Xızmet túrin tańlań, chek súwretin júkleń — admin tastıyıqlawı menen dárhal belsendi boladı.",
    receiptCompanyDesc: "Kompaniya abuna tarifin tańlań, chek súwretin júkleń — admin tastıyıqlawı menen barlıq CV kontaktleri ashıladı.",
    cvActivation: "📄 CV belsendiriw",
    weeklyPass: "🚀 7 kúnlik arza",
    price5k: "5 000 sum",
    whichCvLabel: "Qaysı CV ushın tólem qılıp atırsız?",
    myCvFallback: "Meniń rezyumem",
    paidTag: "(Tólengen)",
    unpaidTag: "(Tólenbegen)",
    daysUnit: "kún",
    currencyUnit: "sum",
    reportModalTitle: "Shaǵım etiw",
    reportModalDesc: "Orınsız xabarlar yamasa aldawshılıq boyınsha administratorǵa shaǵım jiberiń.",
    reportSent: "Shaǵımıńız qabıl etildi. Administratorlar kórip shıǵadı.",
    reasonLabel: "Sebep:",
    chooseReason: "Sebepti tańlań",
    reasonSpam: "Spam yamasa reklama",
    reasonInappropriate: "Orınsız sózler",
    reasonFraud: "Aldawshılıq gúmanı",
    reasonOther: "Basqa sebep",
    detailsLabel: "Tolıq túsinik:",
    detailsPlaceholder: "Jaǵday haqqında qısqasha maǵlıwmat...",
    cancel: "Biykar etiw",
    sending: "Jiberilmekte...",
    submitReport: "Shaǵım jiberiw",
  },
  uz: {
    emptyTitle: "Hozircha suhbatlar mavjud emas",
    emptyStudent: "Vakansiyalarga ariza topshirganingizda ish beruvchilar bilan ushbu yerda muloqot qilishingiz mumkin.",
    emptyCompany: "Nomzodlar arizalari bo'yicha muloqotlar ushbu bo'limda saqlanadi.",
    emptyAdmin: "Foydalanuvchilar va kompaniyalar murojaatlari ushbu yerda ko'rinadi.",
    threadsTitle: "Suhbatlar",
    searchPlaceholder: "Qidirish...",
    supportTitle: "Qo'llab-quvvatlash xizmati",
    companyBadge: "Kompaniya",
    studentBadge: "Talaba",
    adminSupportBadge: "Admin yordam",
    candidateFallback: "Nomzod",
    userFallback: "Foydalanuvchi",
    supportHint: "Chek rasmi va savollarni shu yerda yuboring",
    vacancyPrefix: "Vakansiya:",
    sendReceiptBtn: "💳 To'lov cheki yuborish",
    sendReceiptBtnFull: "💳 To'lov chekini (rasm) yuborish",
    reportBtn: "Shikoyat",
    reportTitleTooltip: "Noo'rin xatti-harakat bo'yicha shikoyat yuborish",
    emptySupportPrompt: "Savolingizni yozing, rasm biriktiring yoki to'lov cheki rasmini yuboring.",
    emptyDirectPrompt: "Savolingiz yoki murojaatingizni quyida yozib yuboring.",
    oneMsgBlockedBanner: "Siz ariza va birinchi xabaringizni yubordingiz. Spamdan himoya qoidasiga ko'ra, kompaniya javob berishini kuting.",
    attachImageTitle: "Rasm biriktirish",
    waitCompanyPlaceholder: "Kompaniya javob berishini kuting...",
    supportInputPlaceholder: "Xabar yozing yoki rasm yuboring...",
    directInputPlaceholder: "Xabar yozing...",
    sendBtn: "Yuborish",
    receiptModalTitle: "💳 To'lov chekini yuborish",
    receiptStudentDesc: "Xizmat turini tanlang, chek rasmini yuklang — admin tasdiqlashi bilan darhol faollashadi.",
    receiptCompanyDesc: "Kompaniya obuna tarifini tanlang, chek rasmini yuklang — admin tasdiqlashi bilan barcha CV kontaktlari va PDF lar ochiladi.",
    cvActivation: "📄 CV faollashtirish",
    weeklyPass: "🚀 7 kunlik ariza",
    price5k: "5 000 so'm",
    whichCvLabel: "Qaysi CV uchun to'lov qilyapsiz?",
    myCvFallback: "Mening rezyumem",
    paidTag: "(To'langan)",
    unpaidTag: "(To'lanmagan)",
    daysUnit: "kun",
    currencyUnit: "so'm",
    reportModalTitle: "Shikoyat qilish",
    reportModalDesc: "Noo'rin xabarlar yoki firibgarlik holati bo'yicha administratorga shikoyat yuboring.",
    reportSent: "Shikoyatingiz qabul qilindi. Administratorlar ko'rib chiqadi.",
    reasonLabel: "Sabab:",
    chooseReason: "Sababni tanlang",
    reasonSpam: "Spam yoki reklama",
    reasonInappropriate: "Noo'rin so'zlar",
    reasonFraud: "Firibgarlik shubhasi",
    reasonOther: "Boshqa sabab",
    detailsLabel: "Batafsil izoh:",
    detailsPlaceholder: "Vaziyat haqida qisqacha ma'lumot...",
    cancel: "Bekor qilish",
    sending: "Yuborilmoqda...",
    submitReport: "Shikoyat yuborish",
  },
  ru: {
    emptyTitle: "Пока нет диалогов",
    emptyStudent: "После отклика на вакансию здесь появится переписка с работодателями.",
    emptyCompany: "Здесь сохраняются диалоги по откликам кандидатов.",
    emptyAdmin: "Здесь отображаются обращения пользователей и компаний.",
    threadsTitle: "Диалоги",
    searchPlaceholder: "Поиск...",
    supportTitle: "Служба поддержки",
    companyBadge: "Компания",
    studentBadge: "Студент",
    adminSupportBadge: "Поддержка",
    candidateFallback: "Кандидат",
    userFallback: "Пользователь",
    supportHint: "Отправляйте сюда чеки оплаты и ваши вопросы",
    vacancyPrefix: "Вакансия:",
    sendReceiptBtn: "💳 Отправить чек",
    sendReceiptBtnFull: "💳 Отправить чек оплаты (фото)",
    reportBtn: "Жалоба",
    reportTitleTooltip: "Отправить жалобу на нарушение",
    emptySupportPrompt: "Напишите ваш вопрос, прикрепите изображение или чек оплаты.",
    emptyDirectPrompt: "Напишите ваше сообщение ниже.",
    oneMsgBlockedBanner: "Вы отправили отклик и первое сообщение. Для защиты от спама дождитесь ответа компании.",
    attachImageTitle: "Прикрепить фото",
    waitCompanyPlaceholder: "Дождитесь ответа компании...",
    supportInputPlaceholder: "Напишите сообщение или отправьте фото...",
    directInputPlaceholder: "Напишите сообщение...",
    sendBtn: "Отправить",
    receiptModalTitle: "💳 Отправка чека оплаты",
    receiptStudentDesc: "Выберите услугу и загрузите фото чека — доступ откроется сразу после проверки администратором.",
    receiptCompanyDesc: "Выберите тариф подписки и загрузите чек — после подтверждения откроются контакты и PDF всех кандидатов.",
    cvActivation: "📄 Активация CV",
    weeklyPass: "🚀 7-дневный доступ",
    price5k: "5 000 сум",
    whichCvLabel: "За какое резюме вы оплачиваете?",
    myCvFallback: "Моё резюме",
    paidTag: "(Оплачено)",
    unpaidTag: "(Не оплачено)",
    daysUnit: "дн.",
    currencyUnit: "сум",
    reportModalTitle: "Пожаловаться",
    reportModalDesc: "Сообщите администратору о спаме, оскорблениях или подозрении на мошенничество.",
    reportSent: "Жалоба принята. Администраторы рассмотрят обращение.",
    reasonLabel: "Причина:",
    chooseReason: "Выберите причину",
    reasonSpam: "Спам или реклама",
    reasonInappropriate: "Неуместные сообщения",
    reasonFraud: "Подозрение на мошенничество",
    reasonOther: "Другая причина",
    detailsLabel: "Подробности:",
    detailsPlaceholder: "Кратко опишите ситуацию...",
    cancel: "Отмена",
    sending: "Отправка...",
    submitReport: "Отправить жалобу",
  },
  en: {
    emptyTitle: "No conversations yet",
    emptyStudent: "When you apply for vacancies, your messages with employers will appear here.",
    emptyCompany: "Conversations with applicants will appear here.",
    emptyAdmin: "User and company support requests appear here.",
    threadsTitle: "Messages",
    searchPlaceholder: "Search...",
    supportTitle: "Support Center",
    companyBadge: "Company",
    studentBadge: "Student",
    adminSupportBadge: "Support",
    candidateFallback: "Candidate",
    userFallback: "User",
    supportHint: "Send payment receipts and questions here",
    vacancyPrefix: "Vacancy:",
    sendReceiptBtn: "💳 Send receipt",
    sendReceiptBtnFull: "💳 Upload payment receipt",
    reportBtn: "Report",
    reportTitleTooltip: "Report inappropriate behavior",
    emptySupportPrompt: "Write your question, attach an image, or upload a payment receipt.",
    emptyDirectPrompt: "Write your message below.",
    oneMsgBlockedBanner: "You sent your application and first message. To prevent spam, please wait for the company to reply.",
    attachImageTitle: "Attach image",
    waitCompanyPlaceholder: "Waiting for company reply...",
    supportInputPlaceholder: "Write a message or attach an image...",
    directInputPlaceholder: "Write a message...",
    sendBtn: "Send",
    receiptModalTitle: "💳 Upload Payment Receipt",
    receiptStudentDesc: "Select a service and upload the receipt screenshot — it activates as soon as an admin approves.",
    receiptCompanyDesc: "Select a company plan and upload the receipt — all CV contacts and PDFs unlock upon approval.",
    cvActivation: "📄 Activate CV",
    weeklyPass: "🚀 7-day apply pass",
    price5k: "5,000 UZS",
    whichCvLabel: "Which CV are you activating?",
    myCvFallback: "My Resume",
    paidTag: "(Paid)",
    unpaidTag: "(Unpaid)",
    daysUnit: "days",
    currencyUnit: "UZS",
    reportModalTitle: "Submit a Report",
    reportModalDesc: "Report spam, inappropriate language, or suspected fraud to our administrators.",
    reportSent: "Your report has been submitted. Our team will review it.",
    reasonLabel: "Reason:",
    chooseReason: "Select a reason",
    reasonSpam: "Spam or advertising",
    reasonInappropriate: "Inappropriate language",
    reasonFraud: "Suspected fraud",
    reasonOther: "Other",
    detailsLabel: "Details:",
    detailsPlaceholder: "Briefly describe what happened...",
    cancel: "Cancel",
    sending: "Sending...",
    submitReport: "Submit report",
  },
} as const;

export function ChatRoom({
  initialConversations,
  initialSupportThreads = [],
  currentUserId,
  currentUserRole,
  selectedConversationId,
  supportOnly = false,
  studentCvs = [],
}: Props) {
  const rawLocale = useLocale();
  const cLang =
    rawLocale === "kk" || rawLocale === "ru" || rawLocale === "en"
      ? rawLocale
      : "uz";
  const ct = CHAT_COPY[cLang];
  const [conversations, setConversations] = useState(initialConversations);
  const [supportThreads, setSupportThreads] = useState(initialSupportThreads);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeId, setActiveId] = useState(
    selectedConversationId ||
      initialConversations[0]?.id ||
      (initialSupportThreads[0]
        ? `support:${initialSupportThreads[0].id}`
        : ""),
  );
  const [mobileShowThread, setMobileShowThread] = useState(
    Boolean(selectedConversationId || supportOnly),
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [attachedImageName, setAttachedImageName] = useState<string>("");
  const [attachingImage, setAttachingImage] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();

  // Quick Payment Receipt modal right inside Support chat (for Student & Company)
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [studentPayPurpose, setStudentPayPurpose] = useState<
    "CV_CREATION" | "WEEKLY_APPLY_PASS"
  >("CV_CREATION");
  const defaultUnpaidCvId =
    studentCvs.find((c) => !c.isPaid)?.id ?? studentCvs[0]?.id ?? "";
  const [selectedPayCvId, setSelectedPayCvId] = useState(defaultUnpaidCvId);
  const [selectedPlanId, setSelectedPlanId] = useState<
    "START_7" | "STANDARD_15" | "PRO_30"
  >("STANDARD_15");

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [reportError, setReportError] = useState<string>();

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const singleSupportLayout = supportOnly && currentUserRole !== "ADMIN";

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSupport = normalizedQuery
    ? supportThreads.filter((st) =>
        `${st.user.companyName ?? ""} ${st.user.email}`
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : supportThreads;
  const filteredConversations = normalizedQuery
    ? conversations.filter((c) =>
        `${c.company.name ?? ""} ${c.studentName ?? ""} ${c.vacancy?.title ?? ""}`
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : conversations;

  const isSupportActive = activeId.startsWith("support:");
  const activeSupportId = isSupportActive ? activeId.slice(8) : "";
  const activeSupport = isSupportActive
    ? supportThreads.find((st) => st.id === activeSupportId)
    : undefined;
  const activeConv = !isSupportActive
    ? conversations.find((c) => c.id === activeId)
    : undefined;

  const loadActiveMessages = useCallback(async () => {
    if (!activeId) return;
    const url = activeId.startsWith("support:")
      ? `/api/support/threads/${activeId.slice(8)}/messages`
      : `/api/chat/conversations/${activeId}/messages`;
    const res = await getJson<{ messages: Message[] }>(url);
    if (res.ok) {
      setMessages(res.data.messages);
    }
  }, [activeId]);

  // Keep conversations and support threads fresh (pause when tab is hidden)
  useEffect(() => {
    let isMounted = true;
    let inFlight = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleNext = () => {
      if (!isMounted) return;
      if (timer) clearTimeout(timer);
      if (typeof document !== "undefined" && document.hidden) return;
      timer = setTimeout(() => {
        void refreshAll();
      }, 12_000);
    };

    async function refreshAll() {
      if (!isMounted || inFlight) return;
      if (typeof document !== "undefined" && document.hidden) return;
      inFlight = true;
      try {
        const [convRes, supRes] = await Promise.all([
          currentUserRole === "ADMIN" || supportOnly
            ? Promise.resolve(null)
            : getJson<{ conversations: ConversationSummary[] }>(
                "/api/chat/conversations",
              ),
          getJson<{
            threads: Array<{
              id: string;
              updatedAt: string;
              user: {
                id: string;
                email: string;
                role: Role;
                company?: { name: string | null } | null;
              };
              messages: Message[];
            }>;
          }>("/api/support/threads"),
        ]);

        if (!isMounted) return;
        if (convRes && convRes.ok) {
          setConversations(convRes.data.conversations);
        }
        if (supRes.ok) {
          const mapped: SupportThreadSummary[] = supRes.data.threads.map(
            (st) => ({
              id: st.id,
              updatedAt: st.updatedAt,
              user: {
                id: st.user.id,
                email: st.user.email,
                role: st.user.role,
                companyName: st.user.company?.name ?? null,
              },
              messages: st.messages,
            }),
          );
          setSupportThreads(mapped);
          setActiveId(
            (prev) =>
              prev ||
              (convRes && convRes.ok
                ? convRes.data.conversations[0]?.id
                : "") ||
              (mapped[0] ? `support:${mapped[0].id}` : ""),
          );
        }
      } finally {
        inFlight = false;
        scheduleNext();
      }
    }

    const onVisibilityChange = () => {
      if (!document.hidden) {
        void refreshAll();
      } else if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    scheduleNext();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      isMounted = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [currentUserRole, supportOnly]);

  // Load messages whenever active conversation/support thread changes (adaptive & visibility-aware)
  useEffect(() => {
    if (!activeId) return;
    let isMounted = true;
    let inFlight = false;
    let idlePolls = 0;
    let lastSig = "";
    let timer: ReturnType<typeof setTimeout> | null = null;
    setMessages([]);
    setAttachedImage(null);
    setAttachedImageName("");
    setError(undefined);

    const url = activeId.startsWith("support:")
      ? `/api/support/threads/${activeId.slice(8)}/messages`
      : `/api/chat/conversations/${activeId}/messages`;

    const scheduleNext = () => {
      if (!isMounted) return;
      if (timer) clearTimeout(timer);
      if (typeof document !== "undefined" && document.hidden) return;
      const delayMs = idlePolls >= 3 ? 12_000 : 5_000;
      timer = setTimeout(() => {
        void load();
      }, delayMs);
    };

    async function load() {
      if (!isMounted || inFlight) return;
      if (typeof document !== "undefined" && document.hidden) return;
      inFlight = true;
      try {
        const res = await getJson<{ messages: Message[] }>(url);
        if (res.ok && isMounted) {
          const list = res.data.messages;
          const sig = `${list.length}:${list[list.length - 1]?.id ?? ""}:${list[list.length - 1]?.receiptPaymentStatus ?? ""}`;
          if (sig !== lastSig) {
            lastSig = sig;
            idlePolls = 0;
            setMessages(list);
          } else {
            idlePolls = Math.min(idlePolls + 1, 10);
          }
        }
      } finally {
        inFlight = false;
        scheduleNext();
      }
    }

    const onVisibilityChange = () => {
      if (!document.hidden) {
        idlePolls = 0;
        void load();
      } else if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    void load();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      isMounted = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [activeId]);

  const lastScrolledRef = useRef<{ activeId: string; lastMsgId: string | null }>({
    activeId: "",
    lastMsgId: null,
  });

  useEffect(() => {
    const lastMsgId = messages[messages.length - 1]?.id ?? null;
    const prev = lastScrolledRef.current;
    if (
      prev.activeId !== activeId ||
      (lastMsgId && lastMsgId !== prev.lastMsgId)
    ) {
      lastScrolledRef.current = { activeId, lastMsgId };
      if (lastMsgId) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [activeId, messages]);

  // 1-message rule check (applies only to student vacancy chats before company replies once):
  const studentHasSent = messages.some((m) => m.senderRole === "STUDENT");
  const companyHasReplied = messages.some((m) => m.senderRole === "COMPANY");
  const isOneMessageRuleBlocked =
    !isSupportActive &&
    currentUserRole === "STUDENT" &&
    studentHasSent &&
    !companyHasReplied;

  async function handleAttachImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(undefined);
    setAttachingImage(true);
    try {
      const compressed = await compressImageForUpload(file);
      setAttachedImage(compressed);
      setAttachedImageName(file.name || "rasm.jpg");
    } catch {
      setError("Rasmni o'qishda xatolik. Iltimos, JPG yoki PNG rasm tanlang.");
    } finally {
      setAttachingImage(false);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const hasContent = Boolean(
      text.trim() || (isSupportActive && attachedImage),
    );
    if (!hasContent || sending || isOneMessageRuleBlocked || !activeId) return;

    setSending(true);
    setError(undefined);

    const url = isSupportActive
      ? `/api/support/threads/${activeSupportId}/messages`
      : `/api/chat/conversations/${activeId}/messages`;

    try {
      const payload = isSupportActive
        ? {
            ...(text.trim() ? { text: text.trim() } : {}),
            ...(attachedImage ? { imageDataUrl: attachedImage } : {}),
          }
        : { text: text.trim() };

      const res = await postJson<{ ok: boolean; message: Message }>(
        url,
        payload,
      );

      if (res.ok) {
        setText("");
        setAttachedImage(null);
        setAttachedImageName("");
        setMessages((prev) => [...prev, res.data.message]);
      } else {
        setError(res.error || "Xabarni yuborib bo'lmadi");
      }
    } catch (err: unknown) {
      const errorObj = err as { message?: string };
      setError(errorObj?.message || "Xatolik");
    } finally {
      setSending(false);
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reportReason.trim()) return;

    setReporting(true);
    setReportError(undefined);
    try {
      const otherUserId =
        currentUserRole === "STUDENT"
          ? activeConv?.company.userId || activeConv?.company.id || ""
          : activeConv?.studentId || "";

      const res = await postJson<{ ok: boolean }>("/api/chat/complaints", {
        reportedUserId: otherUserId,
        conversationId: activeId,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });

      if (!res.ok) {
        setReportError(res.error || "Shikoyat yuborib bo'lmadi");
        return;
      }

      setReportSent(true);
      setTimeout(() => {
        setShowReportModal(false);
        setReportSent(false);
        setReportReason("");
        setReportDetails("");
      }, 1500);
    } catch {
      setReportError("Xatolik yuz berdi");
    } finally {
      setReporting(false);
    }
  }

  if (conversations.length === 0 && supportThreads.length === 0) {
    return (
      <div className="border-line bg-card/85 shadow-soft rounded-3xl border p-8 text-center backdrop-blur-xl sm:p-12">
        <div className="bg-primary-soft text-primary-text mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
          <MessageIcon size={24} />
        </div>
        <h3 className="text-text mt-4 text-xl font-bold">{ct.emptyTitle}</h3>
        <p className="text-subtle mx-auto mt-1.5 max-w-md text-sm">
          {currentUserRole === "STUDENT"
            ? ct.emptyStudent
            : currentUserRole === "COMPANY"
              ? ct.emptyCompany
              : ct.emptyAdmin}
        </p>
      </div>
    );
  }

  const activeCompanyPlan =
    COMPANY_SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId) ??
    COMPANY_SUBSCRIPTION_PLANS[1];

  return (
    <div
      className={`border-line bg-card/90 shadow-float font-ui grid h-[calc(100dvh-10rem)] max-h-[780px] min-h-[430px] grid-cols-1 overflow-hidden rounded-3xl border backdrop-blur-xl ${
        singleSupportLayout ? "" : "md:grid-cols-3"
      }`}
    >
      {/* Conversations list sidebar (hidden on single-thread student/company /support view) */}
      {!singleSupportLayout ? (
        <div
          className={`${mobileShowThread ? "hidden md:flex" : "flex"} border-line bg-card-cool/60 flex-col space-y-3 overflow-y-auto border-b p-3.5 sm:p-4 md:border-r md:border-b-0`}
        >
          <div className="flex items-center justify-between px-1">
            <h3 className="text-text flex items-center gap-2 text-base font-extrabold">
              <MessageIcon size={18} className="text-primary-text" />
              {ct.threadsTitle}
            </h3>
            <span className="bg-primary-soft text-primary-text rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums">
              {supportThreads.length + conversations.length}
            </span>
          </div>

          <div className="relative">
            <SearchIcon
              size={14}
              className="text-subtle pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={ct.searchPlaceholder}
              className="border-line bg-canvas text-text placeholder:text-subtle focus:border-primary w-full rounded-xl border py-2 pr-3 pl-8 text-xs outline-none transition-colors"
            />
          </div>

          <div className="space-y-2">
            {filteredSupport.map((st) => {
              const key = `support:${st.id}`;
              const isSelected = activeId === key;
              const lastMsg = st.messages[0];
              const title =
                currentUserRole === "ADMIN"
                  ? st.user.role === "COMPANY"
                    ? st.user.companyName || st.user.email
                    : st.user.email
                  : ct.supportTitle;
              const badge =
                currentUserRole === "ADMIN"
                  ? st.user.role === "COMPANY"
                    ? ct.companyBadge
                    : ct.studentBadge
                  : ct.adminSupportBadge;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setActiveId(key);
                    setMobileShowThread(true);
                  }}
                  className={`w-full rounded-2xl border p-3 text-left transition-all duration-200 ${
                    isSelected
                      ? "border-primary/60 bg-card shadow-soft"
                      : "hover:bg-card/80 border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-text truncate text-sm font-bold">
                      {title}
                    </h4>
                    <span className="text-subtle shrink-0 text-[10px]">
                      {formatDateTime(new Date(st.updatedAt))}
                    </span>
                  </div>
                  <p className="text-primary-text mt-0.5 truncate text-xs font-semibold">
                    {badge}
                  </p>
                  {lastMsg && (
                    <p className="text-subtle mt-1 truncate text-xs">
                      {lastMsg.text}
                    </p>
                  )}
                </button>
              );
            })}

            {filteredConversations.map((c) => {
              const isSelected = c.id === activeId;
              const lastMsg = c.messages[0];
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveId(c.id);
                    setMobileShowThread(true);
                  }}
                  className={`w-full rounded-2xl border p-3 text-left transition-all duration-200 ${
                    isSelected
                      ? "border-primary/60 bg-card shadow-soft"
                      : "hover:bg-card/80 border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-text truncate text-sm font-bold">
                      {currentUserRole === "STUDENT"
                        ? (c.company.name ?? ct.companyBadge)
                        : (c.studentName ?? ct.candidateFallback)}
                    </h4>
                    <span className="text-subtle shrink-0 text-[10px]">
                      {formatDateTime(new Date(c.updatedAt))}
                    </span>
                  </div>
                  {c.vacancy && (
                    <p className="text-primary-text mt-0.5 truncate text-xs font-semibold">
                      {c.vacancy.title}
                    </p>
                  )}
                  {lastMsg && (
                    <p className="text-subtle mt-1 truncate text-xs">
                      {lastMsg.text}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Chat Thread */}
      <div
        className={`${
          singleSupportLayout || mobileShowThread ? "flex" : "hidden md:flex"
        } bg-canvas/70 min-h-0 flex-col ${singleSupportLayout ? "" : "md:col-span-2"}`}
      >
        {/* Chat header */}
        <div className="border-line bg-card/85 flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-3 backdrop-blur-md sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2">
            {!singleSupportLayout ? (
              <button
                type="button"
                onClick={() => setMobileShowThread(false)}
                className="border-line text-text hover:bg-card-cool shrink-0 rounded-xl border px-2.5 py-1.5 text-xs font-semibold md:hidden"
              >
                {"←"}
              </button>
            ) : null}
            <div className="min-w-0">
              <h3 className="text-text truncate text-sm font-extrabold sm:text-base">
                {isSupportActive
                  ? currentUserRole === "ADMIN"
                    ? `${activeSupport?.user.companyName || activeSupport?.user.email || ct.userFallback}`
                    : ct.supportTitle
                  : currentUserRole === "STUDENT"
                    ? (activeConv?.company.name ?? ct.companyBadge)
                    : (activeConv?.studentName ?? ct.candidateFallback)}
              </h3>
              {isSupportActive ? (
                <p className="text-subtle truncate text-[11px] font-medium sm:text-xs">
                  {currentUserRole === "ADMIN"
                    ? `${activeSupport?.user.role === "COMPANY" ? ct.companyBadge : ct.studentBadge} · ${activeSupport?.user.email ?? ""}`
                    : ct.supportHint}
                </p>
              ) : activeConv?.vacancy ? (
                <p className="text-subtle truncate text-xs font-medium">
                  {ct.vacancyPrefix} {activeConv.vacancy.title}
                </p>
              ) : null}
            </div>
          </div>

          {isSupportActive && currentUserRole === "COMPANY" ? (
            <button
              type="button"
              onClick={() => setShowReceiptModal(true)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ff7a29] to-[#f05a12] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-xs transition-all hover:brightness-105 active:scale-95 sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <span>{ct.sendReceiptBtn}</span>
            </button>
          ) : !isSupportActive ? (
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="text-subtle hover:bg-danger-soft hover:text-danger shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors"
              title={ct.reportTitleTooltip}
            >
              {ct.reportBtn}
            </button>
          ) : null}
        </div>

        {/* Messages area */}
        <div className="flex-1 space-y-3 overflow-y-auto p-3 sm:p-5">
          {messages.length === 0 ? (
            <div className="text-subtle flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-sm">
              <p>
                {isSupportActive && currentUserRole !== "ADMIN"
                  ? ct.emptySupportPrompt
                  : ct.emptyDirectPrompt}
              </p>
              {isSupportActive && currentUserRole === "COMPANY" ? (
                <button
                  type="button"
                  onClick={() => setShowReceiptModal(true)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff7a29] to-[#f05a12] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm"
                >
                  <span>{ct.sendReceiptBtnFull}</span>
                </button>
              ) : null}
            </div>
          ) : null}
          {messages.map((m) => {
            const isMe = m.senderId === currentUserId;
            const receiptMatch = /\[PAYMENT_RECEIPT:([a-zA-Z0-9_-]+)\]/.exec(
              m.text,
            );
            const receiptPaymentId = receiptMatch?.[1] ?? null;
            const displayText = receiptPaymentId
              ? m.text.replace(/\[PAYMENT_RECEIPT:[a-zA-Z0-9_-]+\]/g, "").trim()
              : m.text;

            return (
              <div
                key={m.id}
                className={`flex ${isMe ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm shadow-soft sm:max-w-[75%] sm:px-4 ${
                    isMe
                      ? "bg-primary text-on-primary rounded-br-none"
                      : "border-line bg-card text-text rounded-bl-none border"
                  }`}
                >
                  {displayText ? (
                    <p className="leading-relaxed break-words whitespace-pre-line">
                      {displayText}
                    </p>
                  ) : null}

                  {/* General image attachment in Support chat */}
                  {m.imageUrl ? (
                    <a
                      href={m.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`block overflow-hidden rounded-xl border border-white/20 shadow-sm ${
                        displayText ? "mt-2.5" : ""
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.imageUrl}
                        alt="Yuborilgan rasm"
                        className="max-h-60 w-full max-w-[260px] rounded-xl object-contain"
                      />
                    </a>
                  ) : null}

                  {/* Payment receipt image + Admin Approve/Reject buttons */}
                  {receiptPaymentId ? (
                    <div className="mt-2.5 space-y-2.5">
                      <a
                        href={`/api/payments/${receiptPaymentId}/receipt`}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden rounded-xl border border-white/20 shadow-sm"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/api/payments/${receiptPaymentId}/receipt`}
                          alt="To'lov cheki"
                          className="max-h-60 w-full max-w-[260px] rounded-xl object-contain"
                        />
                      </a>
                      {currentUserRole === "ADMIN" && m.receiptPaymentStatus ? (
                        <div className="rounded-xl bg-white/95 p-2 text-slate-900 shadow-xs">
                          <AdminPaymentRowActions
                            paymentId={receiptPaymentId}
                            initialStatus={m.receiptPaymentStatus}
                            hasReceipt={false}
                            onStatusChange={() => {
                              void loadActiveMessages();
                            }}
                          />
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <div
                    className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                      isMe ? "text-on-primary/75" : "text-subtle"
                    }`}
                  >
                    <span>{formatDateTime(new Date(m.createdAt))}</span>
                    {isMe && <span>{m.readAt ? "✓✓" : "✓"}</span>}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* 1-message rule banner for student */}
        {isOneMessageRuleBlocked && (
          <div className="border-line bg-warning-soft text-warning border-t p-3 text-center text-xs font-semibold">
            {ct.oneMsgBlockedBanner}
          </div>
        )}

        {/* Input area */}
        <form
          onSubmit={handleSend}
          className="border-line bg-card/85 space-y-2 border-t p-2.5 backdrop-blur-md sm:p-3.5"
        >
          {error && (
            <p className="text-danger px-1 text-xs font-semibold">{error}</p>
          )}

          {/* Attached image preview before sending */}
          {isSupportActive && attachedImage ? (
            <div className="border-line bg-canvas flex items-center justify-between gap-2 rounded-2xl border p-2">
              <div className="flex min-w-0 items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={attachedImage}
                  alt="Biriktirilgan rasm"
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
                <span className="text-text truncate text-xs font-semibold">
                  {attachedImageName || "rasm.jpg"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAttachedImage(null);
                  setAttachedImageName("");
                }}
                className="text-subtle hover:text-danger shrink-0 cursor-pointer rounded-lg px-2 py-1 text-xs font-bold"
              >
                {"✕"}
              </button>
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            {isSupportActive ? (
              <label
                className="border-line bg-canvas text-text hover:border-primary hover:text-primary-text inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl border text-base transition-colors"
                title={ct.attachImageTitle}
              >
                <span>{attachingImage ? "…" : "📷"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={attachingImage || sending}
                  onChange={handleAttachImage}
                  className="hidden"
                />
              </label>
            ) : null}

            <input
              type="text"
              value={text}
              disabled={sending || isOneMessageRuleBlocked}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                isOneMessageRuleBlocked
                  ? ct.waitCompanyPlaceholder
                  : isSupportActive
                    ? ct.supportInputPlaceholder
                    : ct.directInputPlaceholder
              }
              className="border-line bg-canvas text-text placeholder:text-subtle focus:border-primary min-w-0 flex-1 rounded-2xl border px-3.5 py-2.5 text-sm outline-none transition-colors disabled:opacity-60 sm:px-4"
            />
            <button
              type="submit"
              disabled={
                sending ||
                attachingImage ||
                isOneMessageRuleBlocked ||
                (!text.trim() && !(isSupportActive && attachedImage))
              }
              className="bg-primary text-on-primary shadow-primary hover:bg-primary-hover inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl px-3.5 text-sm font-bold transition-all active:scale-[0.98] disabled:opacity-50 sm:px-5"
              aria-label={ct.sendBtn}
            >
              <SendIcon size={15} />
              <span className="hidden sm:inline">{ct.sendBtn}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Payment Receipt Upload Modal inside Support Chat (Student & Company) */}
      {showReceiptModal && currentUserRole !== "ADMIN" ? (
        <div
          className="ds-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowReceiptModal(false);
          }}
        >
          <div className="ds-modal-panel border-line bg-card text-text shadow-float max-h-[92dvh] w-full max-w-xl space-y-4 overflow-y-auto rounded-t-3xl border p-5 sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-black sm:text-lg">
                  {ct.receiptModalTitle}
                </h3>
                <p className="text-subtle mt-1 text-xs leading-relaxed">
                  {currentUserRole === "STUDENT"
                    ? ct.receiptStudentDesc
                    : ct.receiptCompanyDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="text-subtle hover:text-text cursor-pointer rounded-xl px-2 py-1 text-lg font-bold"
              >
                {"✕"}
              </button>
            </div>

            {currentUserRole === "STUDENT" ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStudentPayPurpose("CV_CREATION")}
                    className={`cursor-pointer rounded-2xl border p-3 text-left text-xs font-extrabold transition-all ${
                      studentPayPurpose === "CV_CREATION"
                        ? "border-primary bg-primary-soft text-primary-text"
                        : "border-line bg-canvas text-text"
                    }`}
                  >
                    <p>{ct.cvActivation}</p>
                    <p className="text-subtle mt-0.5 text-[11px] font-semibold">
                      {ct.price5k}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentPayPurpose("WEEKLY_APPLY_PASS")}
                    className={`cursor-pointer rounded-2xl border p-3 text-left text-xs font-extrabold transition-all ${
                      studentPayPurpose === "WEEKLY_APPLY_PASS"
                        ? "border-primary bg-primary-soft text-primary-text"
                        : "border-line bg-canvas text-text"
                    }`}
                  >
                    <p>{ct.weeklyPass}</p>
                    <p className="text-subtle mt-0.5 text-[11px] font-semibold">
                      {ct.price5k}
                    </p>
                  </button>
                </div>

                {studentPayPurpose === "CV_CREATION" && studentCvs.length > 0 ? (
                  <div className="space-y-1">
                    <label className="text-subtle text-xs font-bold">
                      {ct.whichCvLabel}
                    </label>
                    <select
                      value={selectedPayCvId}
                      onChange={(e) => setSelectedPayCvId(e.target.value)}
                      className="border-line bg-canvas text-text focus:border-primary w-full rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
                    >
                      {studentCvs.map((cv) => (
                        <option key={cv.id} value={cv.id}>
                          {`${cv.title || ct.myCvFallback} ${cv.isPaid ? ct.paidTag : ct.unpaidTag}`}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <ManualCardPaymentBox
                  key={`${studentPayPurpose}:${selectedPayCvId}`}
                  purpose={studentPayPurpose}
                  amountUzs={5000}
                  cvId={
                    studentPayPurpose === "CV_CREATION" && selectedPayCvId
                      ? selectedPayCvId
                      : undefined
                  }
                  onSubmitted={() => {
                    setShowReceiptModal(false);
                    void loadActiveMessages();
                  }}
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {COMPANY_SUBSCRIPTION_PLANS.map((plan) => {
                    const active = plan.id === selectedPlanId;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`cursor-pointer rounded-2xl border p-2.5 text-left transition-all ${
                          active
                            ? "border-primary bg-primary-soft text-primary-text"
                            : "border-line bg-canvas text-text"
                        }`}
                      >
                        <p className="text-xs font-black">{plan.name}</p>
                        <p className="text-subtle text-[11px] font-semibold">
                          {`${plan.days} ${ct.daysUnit}`}
                        </p>
                        <p className="mt-1 text-xs font-black tabular-nums">
                          {`${plan.priceUzs.toLocaleString("en-US")} ${ct.currencyUnit}`}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <ManualCardPaymentBox
                  key={activeCompanyPlan.id}
                  purpose="VACANCY_UNLOCK"
                  planId={activeCompanyPlan.id}
                  amountUzs={activeCompanyPlan.priceUzs}
                  onSubmitted={() => {
                    setShowReceiptModal(false);
                    void loadActiveMessages();
                  }}
                />
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Complaint Modal */}
      {showReportModal && (
        <div
          className="ds-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowReportModal(false);
          }}
        >
          <div className="ds-modal-panel border-line bg-card text-text shadow-float w-full max-w-md space-y-4 rounded-3xl border p-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold">{ct.reportModalTitle}</h3>
                <p className="text-subtle mt-1 text-xs">{ct.reportModalDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-subtle hover:text-text text-xl"
              >
                {"✕"}
              </button>
            </div>

            {reportSent ? (
              <div className="bg-success-soft text-success rounded-xl p-4 text-center text-sm font-bold">
                {ct.reportSent}
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-3">
                {reportError && (
                  <p className="text-danger text-xs font-semibold">
                    {reportError}
                  </p>
                )}
                <div>
                  <label className="text-subtle text-xs font-semibold tracking-wider uppercase">
                    {ct.reasonLabel}
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    required
                    className="border-line bg-canvas text-text focus:border-primary mt-1 w-full rounded-xl border p-2.5 text-sm font-medium outline-none"
                  >
                    <option value="">{ct.chooseReason}</option>
                    <option value="SPAM">{ct.reasonSpam}</option>
                    <option value="INAPPROPRIATE">{ct.reasonInappropriate}</option>
                    <option value="FRAUD">{ct.reasonFraud}</option>
                    <option value="OTHER">{ct.reasonOther}</option>
                  </select>
                </div>

                <div>
                  <label className="text-subtle text-xs font-semibold tracking-wider uppercase">
                    {ct.detailsLabel}
                  </label>
                  <textarea
                    rows={3}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder={ct.detailsPlaceholder}
                    className="border-line bg-canvas text-text focus:border-primary mt-1 w-full rounded-xl border p-2.5 text-sm outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="text-subtle hover:bg-card-cool hover:text-text rounded-xl px-4 py-2 text-xs font-medium transition-colors"
                  >
                    {ct.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={reporting || !reportReason}
                    className="bg-danger text-on-primary hover:bg-danger/90 rounded-xl px-5 py-2 text-xs font-bold shadow disabled:opacity-50"
                  >
                    {reporting ? ct.sending : ct.submitReport}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
