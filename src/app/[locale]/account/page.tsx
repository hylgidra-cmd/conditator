import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { currentUser } from "@/backend/auth/current-user";
import { getUnreadMessageCount } from "@/backend/chat/unread";
import { parsePrivacy } from "@/backend/cv/privacy";
import { db } from "@/backend/db";
import { formatDate } from "@/backend/format-date";
import { getVacancyRankedCandidates } from "@/backend/match/vacancy-fit";
import { FREE_ACCESS_MODE } from "@/backend/payment/free-mode";
import { formatPilotDate, getFreePilotUntil } from "@/backend/settings/pilot";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import {
  HrDashboardView,
  type HrDashboardVacancyStats,
} from "@/frontend/components/company/hr-dashboard-view";
import {
  StudentAccountDashboard,
  type StudentApplicationRow,
  type StudentOpenVacancyRow,
  type StudentRecentMessageRow,
  type StudentSavedVacancyRow,
} from "@/frontend/components/account/student-account-dashboard";
import { LogoutButton } from "@/frontend/components/auth/logout-button";
import { AnimatedNumber, Reveal } from "@/frontend/components/ds/motion";
import {
  ArrowRightIcon,
  BriefcaseIcon,
  BuildingIcon,
  CalendarIcon,
  CheckIcon,
  MailIcon,
  MessageIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from "@/frontend/components/icons";
import { ClientMessages } from "@/i18n/client-messages";
import { Link, redirect } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Account");
  return { title: t("title") };
}

const APPROVAL_TONE = {
  PENDING: "border-primary/30 bg-primary-soft text-primary-text",
  APPROVED: "border-emerald-500/30 bg-success-soft text-success",
  REJECTED: "border-red-500/30 bg-danger-soft text-danger",
} as const;

type CvEducationItem = {
  institution?: string | null;
  degree?: string | null;
  field?: string | null;
};

type CvJsonSubset = {
  fullName?: string | null;
  photo?: string | null;
  location?: string | null;
  skills?: string[];
  contact?: { phone?: string | null };
  education?: CvEducationItem[];
};

function summarizeCvEducation(edu?: CvEducationItem): string {
  if (!edu) return "";
  const degreeField = [edu.degree?.trim(), edu.field?.trim()]
    .filter(Boolean)
    .join(", ");
  const inst = edu.institution?.trim() ?? "";
  if (degreeField && inst) return `${degreeField} (${inst})`;
  return degreeField || inst;
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatMessageTime(
  date: Date,
  now: Date,
  todayLabel: string,
  yesterdayLabel: string,
): string {
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfMsg = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const diffDays = Math.round(
    (startOfToday.getTime() - startOfMsg.getTime()) / 86_400_000,
  );
  if (diffDays === 0) return todayLabel;
  if (diffDays === 1) return yesterdayLabel;
  return formatDate(date);
}

export default async function AccountPage() {
  const sessionUser = await currentUser();
  const locale = await getLocale();
  if (!sessionUser) return redirect({ href: "/login", locale });

  // ================= STUDENT CABINET (NEW STUDIO FULL-STACK DASHBOARD) =================
  if (sessionUser.role === "STUDENT") {
    const now = new Date();
    const [
      student,
      appGroups,
      recentApps,
      savedRows,
      openVacancyList,
      allAppliedVacancyRows,
      unreadMessages,
      pendingPassRow,
      conversations,
      supportThread,
      tStudent,
    ] = await Promise.all([
      db.user.findUnique({
        where: { id: sessionUser.id },
        select: {
          id: true,
          email: true,
          emailVerifiedAt: true,
          applyPassUntil: true,
          fullName: true,
          phone: true,
          city: true,
          educationSummary: true,
          avatarUrl: true,
          createdAt: true,
          cvs: {
            orderBy: { updatedAt: "desc" },
            take: 1,
            select: {
              id: true,
              title: true,
              data: true,
              privacy: true,
              isVisible: true,
              isPaid: true,
              savedAt: true,
              skills: true,
              location: true,
              updatedAt: true,
            },
          },
        },
      }),
      db.vacancyApplication.groupBy({
        by: ["status"],
        where: { studentId: sessionUser.id },
        _count: { _all: true },
      }),
      db.vacancyApplication.findMany({
        where: { studentId: sessionUser.id },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          vacancyId: true,
          status: true,
          createdAt: true,
          vacancy: {
            select: {
              title: true,
              company: {
                select: {
                  id: true,
                  name: true,
                  hasLogo: true,
                },
              },
            },
          },
        },
      }),
      db.savedVacancy.findMany({
        where: { userId: sessionUser.id, vacancy: { status: "ACTIVE" } },
        orderBy: { createdAt: "desc" },
        take: 24,
        select: {
          vacancyId: true,
          vacancy: {
            select: {
              title: true,
              company: {
                select: {
                  id: true,
                  name: true,
                  hasLogo: true,
                },
              },
            },
          },
        },
      }),
      db.vacancy.findMany({
        where: {
          status: "ACTIVE",
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
          company: { approval: "APPROVED", user: { status: "ACTIVE" } },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          title: true,
          location: true,
          salaryFrom: true,
          salaryTo: true,
          currency: true,
          workType: true,
          createdAt: true,
          company: {
            select: {
              id: true,
              name: true,
              hasLogo: true,
            },
          },
        },
      }),
      db.vacancyApplication.findMany({
        where: { studentId: sessionUser.id },
        select: { vacancyId: true },
      }),
      getUnreadMessageCount(sessionUser.id, "STUDENT"),
      db.payment.findFirst({
        where: {
          userId: sessionUser.id,
          purpose: "WEEKLY_APPLY_PASS",
          status: "PENDING",
        },
        select: { id: true },
      }),
      db.conversation.findMany({
        where: { studentId: sessionUser.id },
        orderBy: { updatedAt: "desc" },
        take: 3,
        select: {
          id: true,
          updatedAt: true,
          company: { select: { name: true } },
          vacancy: { select: { title: true } },
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              text: true,
              fileName: true,
              senderId: true,
              readAt: true,
              createdAt: true,
            },
          },
        },
      }),
      db.supportThread.findUnique({
        where: { userId: sessionUser.id },
        select: {
          id: true,
          updatedAt: true,
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              text: true,
              senderId: true,
              readAt: true,
              createdAt: true,
            },
          },
        },
      }),
      getTranslations("StudentAccount"),
    ]);

    if (!student) return redirect({ href: "/login", locale });

    const latestCv = student.cvs[0] ?? null;
    const cvData = (latestCv?.data as CvJsonSubset | null) ?? null;

    const resolvedFullName =
      student.fullName?.trim() || cvData?.fullName?.trim() || "";
    const resolvedPhone =
      student.phone?.trim() || cvData?.contact?.phone?.trim() || "";
    const resolvedCity =
      student.city?.trim() ||
      latestCv?.location?.trim() ||
      cvData?.location?.trim() ||
      "";
    const resolvedEducation =
      student.educationSummary?.trim() ||
      summarizeCvEducation(cvData?.education?.[0]);
    const resolvedAvatar = student.avatarUrl || cvData?.photo || null;

    const hasSkills = Boolean(
      (latestCv?.skills && latestCv.skills.length > 0) ||
        (cvData?.skills && cvData.skills.length > 0),
    );

    // Arizalar hisoblagichi
    let submittedCount = 0;
    let inReviewCount = 0;
    let respondedCount = 0;
    for (const grp of appGroups) {
      const c = grp._count._all;
      if (grp.status === "SUBMITTED") submittedCount += c;
      else if (grp.status === "VIEWED") inReviewCount += c;
      else respondedCount += c;
    }
    const applicationsTotal = submittedCount + inReviewCount + respondedCount;

    // Haftalik ruxsatnoma
    const passActive = Boolean(
      student.applyPassUntil && student.applyPassUntil > now,
    );
    const daysLeft =
      passActive && student.applyPassUntil
        ? Math.max(
            1,
            Math.ceil(
              (student.applyPassUntil.getTime() - now.getTime()) / 86_400_000,
            ),
          )
        : 0;

    // CV karta nomi
    const rawCvTitle = latestCv?.title?.trim() || tStudent("cvCard.defaultFile");
    const cvFileName = rawCvTitle.toLowerCase().endsWith(".pdf")
      ? rawCvTitle
      : `${rawCvTitle}.pdf`;

    const recentApplicationRows: StudentApplicationRow[] = recentApps.map(
      (app) => ({
        id: app.id,
        vacancyId: app.vacancyId,
        companyId: app.vacancy.company.id,
        companyName:
          app.vacancy.company.name?.trim() || tStudent("unknownCompany"),
        companyHasLogo: app.vacancy.company.hasLogo,
        position: app.vacancy.title,
        status: app.status,
        dateLabel: formatDate(app.createdAt),
      }),
    );

    const savedVacancyRows: StudentSavedVacancyRow[] = savedRows.map((row) => ({
      vacancyId: row.vacancyId,
      title: row.vacancy.title,
      companyId: row.vacancy.company.id,
      companyName:
        row.vacancy.company.name?.trim() || tStudent("unknownCompany"),
      companyHasLogo: row.vacancy.company.hasLogo,
    }));

    const appliedVacancyIdSet = new Set(
      allAppliedVacancyRows.map((a) => a.vacancyId),
    );
    const openVacancyRows: StudentOpenVacancyRow[] = openVacancyList.map(
      (v) => {
        const salaryLabel =
          v.salaryFrom || v.salaryTo
            ? [
                v.salaryFrom ? v.salaryFrom.toLocaleString("en-US") : "",
                v.salaryTo ? `– ${v.salaryTo.toLocaleString("en-US")}` : "",
                v.currency,
              ]
                .filter(Boolean)
                .join(" ")
            : null;
        return {
          vacancyId: v.id,
          title: v.title,
          companyId: v.company.id,
          companyName: v.company.name?.trim() || tStudent("unknownCompany"),
          companyHasLogo: v.company.hasLogo,
          location: v.location,
          salaryLabel,
          dateLabel: formatDate(v.createdAt),
          alreadyApplied: appliedVacancyIdSet.has(v.id),
        };
      },
    );

    // So'nggi xabarlar (Kompaniya suhbatlari + Qo'llab-quvvatlash suhbati)
    const todayLabel = tStudent("messagesCard.today");
    const yesterdayLabel = tStudent("messagesCard.yesterday");
    const rawMessageItems: Array<{
      sortAt: number;
      row: StudentRecentMessageRow;
    }> = [];

    for (const conv of conversations) {
      const lastMsg = conv.messages[0];
      if (!lastMsg) continue;
      const senderName =
        conv.company.name?.trim() || tStudent("unknownCompany");
      const snippetText =
        lastMsg.text.trim() || lastMsg.fileName || tStudent("messagesCard.attachment");
      rawMessageItems.push({
        sortAt: lastMsg.createdAt.getTime(),
        row: {
          id: conv.id,
          href: `/chat?id=${encodeURIComponent(conv.id)}`,
          senderName,
          initials: makeInitials(senderName),
          subject: conv.vacancy?.title || tStudent("messagesCard.directSubject"),
          snippet: snippetText,
          timeLabel: formatMessageTime(
            lastMsg.createdAt,
            now,
            todayLabel,
            yesterdayLabel,
          ),
          unread: lastMsg.senderId !== student.id && lastMsg.readAt === null,
        },
      });
    }

    const lastSupportMsg = supportThread?.messages[0];
    if (supportThread && lastSupportMsg) {
      const supportName = tStudent("messagesCard.supportSender");
      rawMessageItems.push({
        sortAt: lastSupportMsg.createdAt.getTime(),
        row: {
          id: `support-${supportThread.id}`,
          href: "/support",
          senderName: supportName,
          initials: "CS",
          subject: tStudent("messagesCard.supportSubject"),
          snippet:
            lastSupportMsg.text
              .replace(/\[(?:IMG|SUPPORT_IMAGE|PAYMENT_RECEIPT):[^\]]+\]\s*/g, "")
              .trim()
              .slice(0, 140) || tStudent("messagesCard.attachment"),
          timeLabel: formatMessageTime(
            lastSupportMsg.createdAt,
            now,
            todayLabel,
            yesterdayLabel,
          ),
          unread:
            lastSupportMsg.senderId !== student.id &&
            lastSupportMsg.readAt === null,
        },
      });
    }

    rawMessageItems.sort((a, b) => b.sortAt - a.sortAt);
    const recentMessageRows = rawMessageItems.slice(0, 3).map((x) => x.row);

    return (
      <ClientMessages namespaces={["StudentAccount"]}>
        <StudentAccountDashboard
          initialProfile={{
            fullName: resolvedFullName,
            email: student.email,
            phone: resolvedPhone,
            city: resolvedCity,
            educationSummary: resolvedEducation,
            avatarUrl: resolvedAvatar,
          }}
          initialPrivacy={{
            cvId: latestCv?.id ?? null,
            hasSavedCv: Boolean(latestCv?.savedAt),
            isPaidCv: FREE_ACCESS_MODE ? true : Boolean(latestCv?.isPaid),
            isVisible: Boolean(latestCv?.isVisible),
            privacy: parsePrivacy(latestCv?.privacy),
          }}
          emailVerified={Boolean(student.emailVerifiedAt)}
          accountCreatedLabel={formatDate(student.createdAt)}
          hasSkills={hasSkills}
          cvInfo={{
            id: latestCv?.id ?? null,
            fileName: cvFileName,
            updatedLabel: latestCv ? formatDate(latestCv.updatedAt) : null,
            hasSavedCv: Boolean(latestCv?.savedAt),
          }}
          stats={{
            applicationsTotal,
            unreadMessages,
            submitted: submittedCount,
            inReview: inReviewCount,
            responded: respondedCount,
          }}
          applyPass={{
            active: passActive,
            daysLeft,
            pendingPayment: Boolean(pendingPassRow),
          }}
          recentApplications={recentApplicationRows}
          openVacancies={openVacancyRows}
          initialSavedVacancies={savedVacancyRows}
          recentMessages={recentMessageRows}
        />
      </ClientMessages>
    );
  }

  // ================= EMPLOYER / COMPANY CABINET (NEW STUDIO FULL-STACK DASHBOARD) =================
  if (sessionUser.role === "COMPANY") {
    const existingCompany = await db.company.findFirst({
      where: {
        OR: [
          { userId: sessionUser.id },
          { members: { some: { userId: sessionUser.id } } },
        ],
      },
      select: {
        id: true,
        name: true,
        industry: true,
        city: true,
        country: true,
        website: true,
        contactEmail: true,
        contactPerson: true,
        size: true,
        description: true,
        hasLogo: true,
        approval: true,
        approvedAt: true,
        subscriptionUntil: true,
        updatedAt: true,
      },
    });

    const company =
      existingCompany ??
      (await db.company.upsert({
        where: { userId: sessionUser.id },
        create: { userId: sessionUser.id },
        update: {},
        select: {
          id: true,
          name: true,
          industry: true,
          city: true,
          country: true,
          website: true,
          contactEmail: true,
          contactPerson: true,
          size: true,
          description: true,
          hasLogo: true,
          approval: true,
          approvedAt: true,
          subscriptionUntil: true,
          updatedAt: true,
        },
      }));

    const langKey: SkillTestLocale =
      locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";

    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const [
      activeVacancies,
      activeVacanciesCount,
      totalAppsCount,
      recentAppsDates,
      recentViewedDates,
      pilotUntilRaw,
    ] = await Promise.all([
      db.vacancy.findMany({
        where: { companyId: company.id, status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      db.vacancy.count({
        where: { companyId: company.id, status: "ACTIVE" },
      }),
      db.vacancyApplication.count({
        where: {
          vacancy: { companyId: company.id },
          cv: { savedAt: { not: null }, user: { status: "ACTIVE" } },
        },
      }),
      db.vacancyApplication.findMany({
        where: {
          vacancy: { companyId: company.id },
          createdAt: { gte: twelveMonthsAgo },
        },
        select: { createdAt: true },
      }),
      db.match.findMany({
        where: {
          vacancy: { companyId: company.id },
          createdAt: { gte: twelveMonthsAgo },
        },
        select: { createdAt: true },
      }),
      getFreePilotUntil(),
    ]);

    const nowDate = new Date();
    const monthlySeries = Array.from({ length: 12 }, (_, idx) => {
      const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - (11 - idx), 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const apps = recentAppsDates.filter(
        (r) => r.createdAt.getFullYear() === y && r.createdAt.getMonth() === m,
      ).length;
      const viewed = recentViewedDates.filter(
        (r) => r.createdAt.getFullYear() === y && r.createdAt.getMonth() === m,
      ).length;
      return { monthIndex: m, apps, viewed, isCurrent: idx === 11 };
    });

    const perVacancyResults = await Promise.all(
      activeVacancies.slice(0, 5).map(async (v) => {
        const res = await getVacancyRankedCandidates(v, {
          limit: v.candidatesNeeded ?? 5,
          minScore: Math.max(50, v.minMatchPct ?? 50),
          locale: langKey,
        });
        return { vacancy: v, result: res };
      }),
    );

    const primary = perVacancyResults[0] ?? null;
    const activeVacancyStats: HrDashboardVacancyStats[] = perVacancyResults.map(
      ({ vacancy, result }) => ({
        vacancyId: vacancy.id,
        vacancyTitle: vacancy.title,
        candidatesNeeded: vacancy.candidatesNeeded ?? 5,
        stats: result.stats,
      }),
    );

    return (
      <HrDashboardView
        locale={langKey}
        companyName={company.name?.trim() || "Candidator"}
        pilotUntilFormatted={formatPilotDate(pilotUntilRaw)}
        activeVacanciesCount={activeVacanciesCount}
        applicationsCount={totalAppsCount}
        viewedCvsCount={recentViewedDates.length}
        monthlySeries={monthlySeries}
        primaryVacancyId={primary?.vacancy.id ?? null}
        primaryVacancyTitle={primary?.vacancy.title ?? null}
        primaryFieldStats={primary?.result.stats ?? null}
        activeVacancyStats={activeVacancyStats}
        topCandidates={primary?.result.candidates ?? []}
      />
    );
  }


  // ================= ADMIN CABINET (UNCHANGED) =================
  const [account, t, tCompany] = await Promise.all([
    db.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        locale: true,
        createdAt: true,
        company: {
          select: {
            id: true,
            name: true,
            approval: true,
            subscriptionUntil: true,
            _count: { select: { vacancies: true } },
          },
        },
      },
    }),
    getTranslations("Account"),
    getTranslations("Company"),
  ]);

  if (!account) return redirect({ href: "/login", locale });

  const now = new Date();
  const companySubActive = Boolean(
    account.company?.subscriptionUntil &&
      account.company.subscriptionUntil > now,
  );

  const displayName =
    account.role === "COMPANY"
      ? account.company?.name || account.email
      : account.email;

  const avatarInitial = displayName.slice(0, 1).toUpperCase();

  return (
    <div className="page-x font-ui max-w-5xl space-y-6 py-8 sm:py-12">
      <Reveal>
        <div className="border-line bg-card/85 shadow-float relative overflow-hidden rounded-3xl border p-6 backdrop-blur-xl sm:p-8">
          <div
            aria-hidden
            className="bg-primary/12 pointer-events-none absolute -top-24 -right-24 size-64 rounded-full blur-3xl"
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="bg-primary text-on-primary shadow-primary flex size-14 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold sm:size-16 sm:text-2xl">
                {avatarInitial}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-primary/10 text-primary rounded-full px-3 py-0.5 text-xs font-bold">
                    {t(`roles.${account.role}`)}
                  </span>
                  {account.emailVerifiedAt ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
                      <CheckIcon size={12} />
                      {t("verified")}
                    </span>
                  ) : null}
                </div>
                <h1 className="text-h2 text-text mt-1.5 font-extrabold tracking-tight">
                  {displayName}
                </h1>
                <p className="text-subtle text-sm">{account.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/change-password"
                className="border-line bg-canvas text-text hover:border-primary inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition-colors"
              >
                <SettingsIcon size={15} />
                {t("resetPassword")}
              </Link>
              <LogoutButton className="border-line bg-card-cool/60 text-danger hover:border-danger/40 hover:bg-danger-soft inline-flex cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition-colors" />
            </div>
          </div>
        </div>
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-12">
        <Reveal delay={75} className="lg:col-span-7">
          <section className="border-line bg-card/90 shadow-soft h-full space-y-5 rounded-3xl border p-6 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-xl">
                <UserIcon size={18} />
              </div>
              <div>
                <h2 className="text-text text-lg font-extrabold">
                  {t("profileInfo")}
                </h2>
                <p className="text-subtle text-xs">{t("subtitle")}</p>
              </div>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="border-line bg-canvas/70 rounded-2xl border p-4">
                <dt className="text-subtle flex items-center gap-1.5 text-xs font-semibold">
                  <UserIcon size={13} />
                  {t("name")}
                </dt>
                <dd className="text-text mt-1.5 truncate text-sm font-bold">
                  {displayName}
                </dd>
              </div>

              <div className="border-line bg-canvas/70 rounded-2xl border p-4">
                <dt className="text-subtle flex items-center gap-1.5 text-xs font-semibold">
                  <MailIcon size={13} />
                  {t("email")}
                </dt>
                <dd className="text-text mt-1.5 truncate text-sm font-bold">
                  {account.email}
                </dd>
              </div>

              <div className="border-line bg-canvas/70 rounded-2xl border p-4">
                <dt className="text-subtle text-xs font-semibold">
                  {t("role")}
                </dt>
                <dd className="text-text mt-1.5 text-sm font-bold">
                  {t(`roles.${account.role}`)}
                </dd>
              </div>

              <div className="border-line bg-canvas/70 rounded-2xl border p-4">
                <dt className="text-subtle text-xs font-semibold">
                  {t("status")}
                </dt>
                <dd className="mt-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                      account.status === "ACTIVE"
                        ? "border-emerald-500/30 bg-success-soft text-success"
                        : "border-red-500/30 bg-danger-soft text-danger"
                    }`}
                  >
                    {account.status === "ACTIVE"
                      ? t("statusActive")
                      : t("statusBlocked")}
                  </span>
                </dd>
              </div>

              <div className="border-line bg-canvas/70 rounded-2xl border p-4">
                <dt className="text-subtle text-xs font-semibold">
                  {t("locale")}
                </dt>
                <dd className="text-text mt-1.5 text-sm font-bold uppercase">
                  {account.locale}
                </dd>
              </div>

              <div className="border-line bg-canvas/70 rounded-2xl border p-4">
                <dt className="text-subtle flex items-center gap-1.5 text-xs font-semibold">
                  <CalendarIcon size={13} />
                  {t("memberSince")}
                </dt>
                <dd className="text-text mt-1.5 text-sm font-bold">
                  {formatDate(account.createdAt)}
                </dd>
              </div>
            </dl>
          </section>
        </Reveal>

        <Reveal delay={150} className="lg:col-span-5">
          <section className="border-line bg-card/90 shadow-soft h-full space-y-5 rounded-3xl border p-6 backdrop-blur-md">
            {account.role === "COMPANY" && account.company ? (
              <>
                <div className="flex items-center gap-2.5">
                  <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-xl">
                    <BuildingIcon size={18} />
                  </div>
                  <h2 className="text-text text-lg font-extrabold">
                    {t("companyStats")}
                  </h2>
                </div>

                <div className="border-line bg-canvas/70 rounded-2xl border p-4">
                  <p className="text-subtle text-xs font-semibold">
                    {t("companyVacancies")}
                  </p>
                  <p className="text-text mt-1 text-2xl font-extrabold">
                    <AnimatedNumber value={account.company._count.vacancies} />
                  </p>
                </div>

                <div
                  className={`rounded-2xl border p-4 ${APPROVAL_TONE[account.company.approval]}`}
                >
                  <p className="text-xs font-bold">{t("companyApproval")}</p>
                  <p className="mt-1 text-sm font-semibold">
                    {tCompany(`status.${account.company.approval}`)}
                  </p>
                </div>

                <div
                  className={`rounded-2xl border p-4 ${
                    companySubActive
                      ? "border-emerald-500/30 bg-success-soft text-success"
                      : "border-line bg-card-cool/50 text-subtle"
                  }`}
                >
                  <p className="text-xs font-bold">{t("companySub")}</p>
                  <p className="mt-1 text-sm font-semibold">
                    {companySubActive && account.company.subscriptionUntil
                      ? t("companySubActive", {
                          date: formatDate(account.company.subscriptionUntil),
                        })
                      : t("companySubInactive")}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-xl">
                  <SettingsIcon size={18} />
                </div>
                <h2 className="text-text text-lg font-extrabold">
                  {t("roles.ADMIN")}
                </h2>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <p className="text-subtle text-xs font-bold uppercase tracking-wider">
                {t("quickActions")}
              </p>

              {account.role === "COMPANY" ? (
                <div className="grid gap-2">
                  <Link
                    href="/company"
                    className="border-line bg-canvas hover:border-primary text-text flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <BuildingIcon size={16} className="text-primary" />
                      {t("companyLink")}
                    </span>
                    <ArrowRightIcon size={15} className="text-subtle" />
                  </Link>
                  <Link
                    href="/company/students"
                    className="border-line bg-canvas hover:border-primary text-text flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <UsersIcon size={16} className="text-primary" />
                      {t("studentsLink")}
                    </span>
                    <ArrowRightIcon size={15} className="text-subtle" />
                  </Link>
                  {!FREE_ACCESS_MODE ? (
                    <Link
                      href="/company/billing"
                      className="border-line bg-canvas hover:border-primary text-text flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <BriefcaseIcon size={16} className="text-primary" />
                        {t("billingLink")}
                      </span>
                      <ArrowRightIcon size={15} className="text-subtle" />
                    </Link>
                  ) : null}
                </div>
              ) : (
                <Link
                  href="/admin"
                  className="border-line bg-canvas hover:border-primary text-text flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <SettingsIcon size={16} className="text-primary" />
                    {t("adminLink")}
                  </span>
                  <ArrowRightIcon size={15} className="text-subtle" />
                </Link>
              )}

              <Link
                href={account.role === "ADMIN" ? "/admin/support" : "/chat"}
                className="border-line bg-canvas hover:border-primary text-text flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-bold transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <MessageIcon size={16} className="text-primary" />
                  {t("chatLink")}
                </span>
                <ArrowRightIcon size={15} className="text-subtle" />
              </Link>
            </div>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
