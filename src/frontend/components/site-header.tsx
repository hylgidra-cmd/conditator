import { getTranslations } from "next-intl/server";
import { buttonClass } from "@/frontend/components/ds/button";
import { cn, FOCUS_RING } from "@/frontend/components/ds/cn";
import { Logo } from "@/frontend/components/ds/logo";
import { Link } from "@/i18n/navigation";
import { browserAccounts, currentUser } from "@/backend/auth/current-user";
import { getUnreadMessageCount } from "@/backend/chat/unread";
import { AccountSwitcher } from "./auth/account-switcher";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileMenu } from "./mobile-menu";
import { ActivePageBadge, NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const t = await getTranslations("Header");
  const user = await currentUser();
  const [unreadCount, accounts] = user
    ? await Promise.all([
        getUnreadMessageCount(user.id, user.role),
        browserAccounts(),
      ])
    : [0, []];

  const sections = [
    { href: "/#student-journey", label: t("navStudents") },
    { href: "/#employer-section", label: t("navEmployers") },
    { href: "/vacancies", label: t("navVacancies") },
    { href: "/#how-it-works", label: t("navDiscover") },
  ];

  const roleLinks = user
    ? [
        ...(user.role === "STUDENT"
          ? [
              { href: "/vacancies", label: t("jobs") },
              { href: "/student/cv", label: t("myCv") },
              { href: "/student/applications", label: t("myApplications") },
              { href: "/chat", label: t("chat") },
            ]
          : []),
        ...(user.role === "COMPANY"
          ? [
              { href: "/company/students", label: t("students") },
              { href: "/company/vacancies", label: t("vacancies") },
              { href: "/chat", label: t("chat") },
              { href: "/company", label: t("company") },
            ]
          : []),
        ...(user.role === "ADMIN"
          ? [
              { href: "/admin", label: t("admin") },
              { href: "/admin/support", label: t("support") },
            ]
          : []),
        { href: "/account", label: t("account") },
      ]
    : [];

  return (
    <header className="font-ui sticky top-0 z-40 w-full border-b border-[#eceef5] bg-white/95 backdrop-blur-xl dark:border-[#272730] dark:bg-[#121216]/95">
      <div className="relative flex h-16 w-full items-center gap-4 px-4 transition-all sm:px-8 lg:h-[74px] lg:px-14">
        <Link
          href="/"
          aria-label={t("homeAria")}
          className={cn("rounded-btn shrink-0", FOCUS_RING)}
        >
          <Logo name={t("logoName")} />
        </Link>
        <ActivePageBadge items={user ? roleLinks : sections} />

        <nav
          aria-label={t("mainNav")}
          className="mx-auto hidden items-center gap-1.5 rounded-full border border-[#eceef5] bg-[#f7f8fc] px-2 py-1.5 lg:flex dark:border-[#272730] dark:bg-[#1a1a20]"
        >
          <NavLinks
            items={user ? roleLinks : sections}
            unreadCount={unreadCount}
          />
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-2.5 lg:ml-0">
          <ThemeToggle
            toDark={t("themeDark")}
            toLight={t("themeLight")}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#eceef5] bg-white text-[#71717a] transition hover:border-[#a5a6f6] hover:text-[#18181b] dark:border-[#272730] dark:bg-[#1a1a20] dark:text-[#9898a6] dark:hover:border-[#a5a6f6] dark:hover:text-white"
          />
          <LocaleSwitcher />
          {user ? (
            <AccountSwitcher
              currentRole={user.role}
              currentEmail={user.email}
              accounts={accounts}
            />
          ) : (
            <div className="hidden items-center gap-2.5 sm:flex">
              <Link
                href="/login"
                className={cn(
                  "inline-flex h-9 items-center justify-center rounded-full border border-[#eceef5] bg-white px-5 text-xs font-bold text-[#18181b] transition-all hover:border-[#a5a6f6] hover:bg-[#f7f8fc] dark:border-[#272730] dark:bg-[#1a1a20] dark:text-[#f4f4f6] dark:hover:border-[#a5a6f6] dark:hover:bg-[#24242d]",
                  FOCUS_RING,
                )}
              >
                {t("login")}
              </Link>
              <Link
                href="/register"
                className={cn(
                  "inline-flex h-9 items-center justify-center rounded-full bg-[#a5a6f6] px-5 text-xs font-bold text-[#18181b] shadow-xs transition-all hover:bg-[#9192f2]",
                  FOCUS_RING,
                )}
              >
                {t("register")}
              </Link>
            </div>
          )}
          <MobileMenu
            items={user ? roleLinks : sections}
            unreadCount={unreadCount}
            openLabel={t("menuOpen")}
            closeLabel={t("menuClose")}
            footer={
              <>
                {user ? (
                  <AccountSwitcher
                    currentRole={user.role}
                    currentEmail={user.email}
                    accounts={accounts}
                    variant="inline"
                  />
                ) : (
                  <>
                    <Link
                      href="/login"
                      className={buttonClass({ variant: "outline", size: "sm" })}
                    >
                      {t("login")}
                    </Link>
                    <Link
                      href="/register"
                      className={buttonClass({ variant: "primary", size: "sm" })}
                    >
                      {t("register")}
                    </Link>
                  </>
                )}
              </>
            }
          />
        </div>
      </div>
    </header>
  );
}
