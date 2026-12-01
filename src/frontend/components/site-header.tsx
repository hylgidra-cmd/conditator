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

const THEME_BUTTON = cn(
  "border-line/90 text-text hover:border-primary/60 hover:bg-white inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-white/85 transition-colors dark:border-orange-400/28 dark:bg-white/10 dark:text-white dark:hover:border-orange-400/60 dark:hover:bg-white/15",
  FOCUS_RING,
);

export async function SiteHeader() {
  const t = await getTranslations("Header");
  const tTheme = await getTranslations("Theme");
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

  const themeToggle = (
    <ThemeToggle
      toDark={tTheme("toDark")}
      toLight={tTheme("toLight")}
      className={THEME_BUTTON}
    />
  );

  return (
    <header className="font-ui border-line/60 sticky top-0 z-40 w-full border-b bg-[#faf8f6]/92 backdrop-blur-xl dark:border-orange-500/16 dark:bg-[#0b0a0a]/88">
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
          className="mx-auto hidden items-center gap-1.5 rounded-full border border-black/[0.06] bg-white/75 px-2.5 py-1.5 shadow-[0_8px_28px_-14px_rgba(20,15,10,0.14)] backdrop-blur-xl lg:flex dark:border-orange-400/20 dark:bg-[#161311]/85 dark:shadow-[0_10px_30px_-14px_rgba(255,107,26,0.28)]"
        >
          <NavLinks
            items={user ? roleLinks : sections}
            unreadCount={unreadCount}
          />
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-2.5 lg:ml-0">
          <LocaleSwitcher />
          <span className="hidden sm:inline-flex">{themeToggle}</span>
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
                  "border-line/90 text-text hover:border-primary/60 hover:bg-white inline-flex h-9 items-center justify-center rounded-full border bg-white/85 px-5 text-xs font-bold transition-all dark:border-orange-400/30 dark:bg-[#171311]/85 dark:text-white dark:hover:border-orange-400/60 dark:hover:bg-[#231b17]",
                  FOCUS_RING,
                )}
              >
                {t("login")}
              </Link>
              <Link
                href="/register"
                className={cn(
                  "inline-flex h-9 items-center justify-center rounded-full bg-gradient-to-r from-[#ff6b1a] to-[#d94608] px-5 text-xs font-bold text-white shadow-[0_8px_18px_-4px_rgba(240,90,18,0.45)] transition-all hover:brightness-110 dark:from-[#ff7a29] dark:to-[#e04b08] dark:shadow-[0_8px_22px_-4px_rgba(255,107,26,0.55)]",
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
                <span className="sm:hidden">{themeToggle}</span>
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
