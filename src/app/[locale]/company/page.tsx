import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { companyAccess } from "@/backend/company/access";
import { requireCompanyPage } from "@/backend/company/page";
import { publicCompany } from "@/backend/company/profile";
import { formatDate } from "@/backend/format-date";
import { FREE_ACCESS_MODE } from "@/backend/payment/free-mode";
import { isCompanySubscribedOrUnlocked } from "@/backend/payment/service";
import { formatPilotDate, getFreePilotUntil } from "@/backend/settings/pilot";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { LogoutButton } from "@/frontend/components/auth/logout-button";
import { CompanyLogo } from "@/frontend/components/company/company-logo";
import { CompanyProfileForm } from "@/frontend/components/company/company-profile-form";
import { CompanySubscribeButton } from "@/frontend/components/company/company-subscription-plans";
import { HrShell } from "@/frontend/components/company/hr-shell";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Company");
  return { title: t("title") };
}

const COPY: Record<
  SkillTestLocale,
  {
    subtitle: string;
    completenessTitle: string;
    logoItem: string;
    descItem: string;
    contactItem: string;
    approvalItem: string;
    approvalTitle: string;
    securityTitle: string;
    changePassword: string;
    logout: string;
  }
> = {
  uz: {
    subtitle: "Profil, tasdiqlash va xavfsizlik",
    completenessTitle: "Profil to'liqligi",
    logoItem: "Logo",
    descItem: "Tavsif",
    contactItem: "Aloqa ma'lumotlari",
    approvalItem: "Tasdiqlash",
    approvalTitle: "Tasdiqlash holati",
    securityTitle: "Xavfsizlik",
    changePassword: "Parolni o'zgartirish",
    logout: "Chiqish",
  },
  kk: {
    subtitle: "Profil, tastıyıqlaw hám qáwipsizlik",
    completenessTitle: "Profil tolıqlıǵı",
    logoItem: "Logo",
    descItem: "Sıpatlama",
    contactItem: "Baylanıs maǵlıwmatları",
    approvalItem: "Tastıyıqlaw",
    approvalTitle: "Tastıyıqlaw jaǵdayı",
    securityTitle: "Qáwipsizlik",
    changePassword: "Paroldi ózgertiw",
    logout: "Shıǵıw",
  },
  ru: {
    subtitle: "Профиль, подтверждение и безопасность",
    completenessTitle: "Заполненность профиля",
    logoItem: "Логотип",
    descItem: "Описание",
    contactItem: "Контактные данные",
    approvalItem: "Подтверждение",
    approvalTitle: "Статус подтверждения",
    securityTitle: "Безопасность",
    changePassword: "Изменить пароль",
    logout: "Выйти",
  },
  en: {
    subtitle: "Profile, verification, and security",
    completenessTitle: "Profile completeness",
    logoItem: "Logo",
    descItem: "Description",
    contactItem: "Contact details",
    approvalItem: "Verification",
    approvalTitle: "Verification status",
    securityTitle: "Security",
    changePassword: "Change password",
    logout: "Log out",
  },
};

export default async function CompanyPage() {
  const { company } = await requireCompanyPage();
  const locale = await getLocale();
  const langKey: SkillTestLocale =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const c = COPY[langKey];
  const t = await getTranslations("Company");
  const access = companyAccess(company);
  const view = publicCompany(company);

  const [hasActiveAbuna, pilotDateRaw] = await Promise.all([
    access.subscriptionActive
      ? Promise.resolve(true)
      : isCompanySubscribedOrUnlocked(company.id),
    getFreePilotUntil(),
  ]);
  const pilotDate = formatPilotDate(pilotDateRaw);

  const buySubBtnLabel = t("buySubBtn");
  const extendSubBtnLabel = t("extendSubBtn");

  const hasLogo = Boolean(view.hasLogo);
  const hasDesc = Boolean(company.description?.trim() || company.industry?.trim());
  const hasContact = Boolean(company.contactPerson?.trim() || company.contactEmail?.trim());
  const isApproved = company.approval === "APPROVED";

  const checklist = [
    { key: "logo", done: hasLogo, label: `${hasLogo ? "✓" : "○"} ${c.logoItem}` },
    { key: "desc", done: hasDesc, label: `${hasDesc ? "✓" : "○"} ${c.descItem}` },
    {
      key: "contact",
      done: hasContact,
      label: `${hasContact ? "✓" : "○"} ${c.contactItem}`,
    },
    {
      key: "approval",
      done: isApproved,
      label: `${isApproved ? "✓" : "○"} ${c.approvalItem}`,
    },
  ];
  const doneCount = checklist.filter((i) => i.done).length;
  const pct = Math.round((doneCount / checklist.length) * 100);
  const pctText = `${pct}%`;

  const subText = FREE_ACCESS_MODE
    ? pilotDate
      ? t("freeAccessBanner", { date: pilotDate })
      : t("freeAccessShort")
    : hasActiveAbuna
      ? company.subscriptionUntil && company.subscriptionUntil > new Date()
        ? t("status.subscriptionActive", {
            date: formatDate(company.subscriptionUntil),
          })
        : t("subscriptionActiveSimple")
      : t("status.subscriptionInactive");

  const approvalBadgeText = `${isApproved ? "✓ " : ""}${t(`status.${company.approval}`)}`;

  return (
    <HrShell
      locale={langKey}
      active="company"
      companyName={company.name?.trim() || "Candidator"}
      title={t("title")}
      subtitle={c.subtitle}
      pilotUntilFormatted={pilotDate}
      showNewVacancyBtn={false}
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        {/* Left: Company Profile Form (Mockup #3 & #11) */}
        <section className="space-y-5 rounded-2xl border border-[#ECEEF5] bg-white p-6 dark:border-[#272730] dark:bg-[#1A1A20]">
          <h2 className="text-base font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
            {t("profile.title")}
          </h2>
          <div className="border-b border-[#ECEEF5] pb-5 dark:border-[#272730]">
            <p className="mb-2 text-xs font-bold text-[#71717A] uppercase dark:text-[#9898A6]">
              {t("logo.title")}
            </p>
            <CompanyLogo initialHasLogo={view.hasLogo} />
          </div>
          <CompanyProfileForm initial={view} isApproved={isApproved} />
        </section>

        {/* Right Sidebar: Completeness Lavender Card + Approval + Security */}
        <aside className="space-y-4">
          <section className="rounded-2xl bg-[#A5A6F6] p-5 text-[#18181B] shadow-[0_6px_20px_-6px_rgba(165,166,246,0.65)]">
            <p className="text-xs font-bold text-[#18181B]/80">
              {c.completenessTitle}
            </p>
            <p className="mt-1 text-3xl font-black tracking-tight tabular-nums">
              {pctText}
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/40">
              <div
                className="h-full rounded-full bg-[#F08A5D]"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-4 flex flex-col items-start gap-2">
              {checklist.map((item) => (
                <span
                  key={item.key}
                  className="inline-flex items-center rounded-full bg-[#18181B] px-3 py-1 text-[11px] font-bold text-white"
                >
                  {item.label}
                </span>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#ECEEF5] bg-white p-5 dark:border-[#272730] dark:bg-[#1A1A20]">
            <h3 className="text-sm font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
              {c.approvalTitle}
            </h3>
            <p
              className={`mt-2.5 rounded-xl px-3 py-2 text-xs font-bold ${
                isApproved
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-[#FDECE4] text-[#B85227] dark:bg-[#F08A5D]/15 dark:text-[#F08A5D]"
              }`}
            >
              {approvalBadgeText}
            </p>
            <p className="mt-2.5 text-xs leading-relaxed text-[#71717A] dark:text-[#9898A6]">
              {subText}
            </p>
            {!FREE_ACCESS_MODE ? (
              <div className="mt-3">
                <CompanySubscribeButton
                  variant="compact"
                  label={hasActiveAbuna ? extendSubBtnLabel : buySubBtnLabel}
                />
              </div>
            ) : null}
          </section>

          <section className="space-y-2.5 rounded-2xl border border-[#ECEEF5] bg-white p-5 dark:border-[#272730] dark:bg-[#1A1A20]">
            <h3 className="text-sm font-extrabold text-[#18181B] dark:text-[#F4F4F6]">
              {c.securityTitle}
            </h3>
            <Link
              href="/change-password"
              className="flex h-10 w-full items-center justify-center rounded-xl border border-[#E5E7F0] bg-white text-xs font-bold text-[#18181B] transition hover:bg-[#F7F8FC] dark:border-[#272730] dark:bg-[#22222A] dark:text-[#F4F4F6] dark:hover:bg-[#2C2C36]"
            >
              {c.changePassword}
            </Link>
            <LogoutButton
              className="flex h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-[#F08A5D] bg-white text-xs font-bold text-[#B85227] transition hover:bg-[#FDECE4] dark:border-[#F08A5D]/70 dark:bg-transparent dark:text-[#F08A5D] dark:hover:bg-[#F08A5D]/15"
            />
          </section>
        </aside>
      </div>
    </HrShell>
  );
}
