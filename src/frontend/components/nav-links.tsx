"use client";

import { cn, FOCUS_RING } from "@/frontend/components/ds/cn";
import { Link, usePathname } from "@/i18n/navigation";

export type NavItem = { href: string; label: string };

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href.startsWith("/#")) return false;
  if (href === "/company" || href === "/admin") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({
  items,
  unreadCount = 0,
}: {
  items: NavItem[];
  unreadCount?: number;
}) {
  const pathname = usePathname();

  return (
    <>
      {items.map((item) => {
        const active = isNavActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "font-ui relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] whitespace-nowrap transition-all duration-200",
              active
                ? "border border-[#f05a12]/28 bg-gradient-to-r from-[#ff6b1a] to-[#e04b08] font-extrabold text-white shadow-[0_6px_16px_-4px_rgba(240,90,18,0.5)] dark:border-[#ff8c42]/45 dark:from-[#ff6b1a] dark:to-[#d94608] dark:text-white"
                : "text-text/80 hover:text-primary-text font-semibold",
              FOCUS_RING,
            )}
          >
            <span>{item.label}</span>
            {item.href === "/chat" && unreadCount > 0 ? (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 py-0.5 text-[11px] leading-none font-extrabold text-slate-950">
                {unreadCount}
              </span>
            ) : null}
          </Link>
        );
      })}
    </>
  );
}

export function ActivePageBadge({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const active = items.find((item) => isNavActive(pathname, item.href));
  if (!active || active.href === "/") return null;

  return (
    <span className="border-primary/35 bg-primary-soft text-primary-text truncate rounded-full border px-2.5 py-1 text-xs font-bold lg:hidden">
      {active.label}
    </span>
  );
}
