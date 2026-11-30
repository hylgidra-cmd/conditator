import { useTranslations } from "next-intl";
import { cn, FOCUS_RING } from "@/frontend/components/ds/cn";
import { Logo } from "@/frontend/components/ds/logo";
import {
  MailIcon,
  PhoneIcon,
  SendIcon,
} from "@/frontend/components/icons";
import { LocaleSwitcher } from "./locale-switcher";
import { Link } from "@/i18n/navigation";
import {
  EMAIL,
  EMAIL_URL,
  PHONE_DISPLAY,
  PHONE_URL,
  TELEGRAM_URL,
} from "@/backend/site";

const LINK_STYLE = cn(
  "text-subtle hover:text-primary-text rounded-md text-sm font-medium transition-colors",
  FOCUS_RING,
);

/** Template-aligned light footer with 3 real link columns, verified channels, and upward language switcher. */
export function SiteFooter() {
  const t = useTranslations("Footer");
  const year = new Date().getFullYear();

  const columns = [
    {
      title: t("platformTitle"),
      links: [
        { href: "/#student-journey", label: t("navStudents") },
        { href: "/#employer-section", label: t("navEmployers") },
        { href: "/vacancies", label: t("navVacancies") },
        { href: "/#how-it-works", label: t("navDiscover") },
      ],
    },
    {
      title: t("resourcesTitle"),
      links: [
        { href: "/student/cv", label: t("cvLink") },
        { href: "/student/personality", label: t("personalityLink") },
        { href: "/support", label: t("supportLink") },
      ],
    },
    {
      title: t("actionsTitle"),
      links: [
        { href: "/company/vacancies/new", label: t("postVacancyLink") },
        { href: "/register", label: t("register") },
        { href: "/login", label: t("login") },
      ],
    },
  ];

  return (
    <footer className="font-ui border-line/70 text-text relative overflow-hidden border-t bg-[#f5efe9] dark:border-orange-500/18 dark:bg-[#090808]">
      {/* Signature Solar Orange bottom horizon glow inspired by candidator-six */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 opacity-70 dark:opacity-95"
        style={{
          background:
            "radial-gradient(65% 95% at 50% 108%, rgba(255,107,26,0.42) 0%, rgba(240,90,18,0.16) 44%, transparent 74%)",
        }}
      />
      <div className="relative z-10 grid w-full grid-cols-1 gap-10 px-4 py-12 sm:px-8 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto] lg:items-start lg:gap-10 lg:px-12 lg:py-14">
        {/* Brand column */}
        <div className="space-y-3">
          <Link
            href="/"
            aria-label={t("navStudents")}
            className={cn("inline-flex rounded-lg", FOCUS_RING)}
          >
            <Logo name="CANDIDATOR" />
          </Link>
          <p className="text-subtle max-w-xs text-sm leading-relaxed">
            {t("shortTagline")}
          </p>
          <p className="text-subtle/80 pt-1 text-xs">{t("rights", { year })}</p>
        </div>

        {/* 3 Real Destination Columns */}
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title} className="space-y-3">
            <h2 className="text-text text-sm font-extrabold">{col.title}</h2>
            <ul className="space-y-2">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={LINK_STYLE}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        {/* Verified Contacts + Language Control */}
        <div className="flex flex-wrap items-center gap-3 lg:flex-nowrap lg:justify-end">
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("telegramLabel")}
            title={t("telegramLabel")}
            className={cn(
              "border-line bg-card text-text hover:border-primary/50 hover:text-primary-text inline-flex size-9 items-center justify-center rounded-full border shadow-xs transition-colors",
              FOCUS_RING,
            )}
          >
            <SendIcon size={15} />
          </a>

          <a
            href={EMAIL_URL}
            aria-label={`${t("emailLabel")}: ${EMAIL}`}
            title={EMAIL}
            className={cn(
              "border-line bg-card text-text hover:border-primary/50 hover:text-primary-text inline-flex size-9 items-center justify-center rounded-full border shadow-xs transition-colors",
              FOCUS_RING,
            )}
          >
            <MailIcon size={15} />
          </a>

          {PHONE_DISPLAY && PHONE_URL ? (
            <a
              href={PHONE_URL}
              aria-label={`${t("phoneLabel")}: ${PHONE_DISPLAY}`}
              title={PHONE_DISPLAY}
              className={cn(
                "border-line bg-card text-text hover:border-primary/50 hover:text-primary-text inline-flex size-9 items-center justify-center rounded-full border shadow-xs transition-colors",
                FOCUS_RING,
              )}
            >
              <PhoneIcon size={15} />
            </a>
          ) : null}

          <div className="border-line bg-card rounded-full border px-1 shadow-xs">
            <LocaleSwitcher direction="up" />
          </div>
        </div>
      </div>

      {/* Oversized Glowing CANDIDATOR Wordmark Bar (inspired by candidator-six) */}
      <div className="relative z-10 border-t border-black/[0.06] px-4 pt-6 pb-8 text-center sm:px-8 lg:px-12 dark:border-orange-500/15">
        <div
          aria-hidden
          className="mx-auto select-none text-[clamp(2.8rem,10.5vw,8.5rem)] leading-[0.88] font-black tracking-[-0.04em] text-[#141313]/90 dark:bg-gradient-to-b dark:from-white dark:via-[#fff1e6] dark:to-[#ff8c42] dark:bg-clip-text dark:text-transparent"
        >
          {"CANDIDATOR"}
        </div>
      </div>
    </footer>
  );
}
