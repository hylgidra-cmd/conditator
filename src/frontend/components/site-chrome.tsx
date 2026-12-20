"use client";

import type { ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";

function useIsDashboard() {
  const pathname = usePathname();
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

function useIsFullBleedShell(isCompany?: boolean) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  if (!isCompany) return false;
  return (
    pathname === "/account" ||
    pathname === "/chat" ||
    pathname === "/company" ||
    pathname.startsWith("/company/")
  );
}

/** Sayt header/footer i. Ish beruvchi HR va Admin kabinetida ikki qavatli header chiqmasligi uchun yashiriladi. */
export function SiteChrome({
  children,
  isCompany,
}: {
  children: ReactNode;
  isCompany?: boolean;
}) {
  const isDash = useIsDashboard();
  const isShell = useIsFullBleedShell(isCompany);
  return isDash || isShell ? null : children;
}

/** Kabinet, kirish, admin va chat sahifalarida marketing footer yashiriladi. */
export function SiteFooterChrome({
  children,
  isCompany,
}: {
  children: ReactNode;
  isCompany?: boolean;
}) {
  const pathname = usePathname();
  const isDash = useIsDashboard();
  const isShell = useIsFullBleedShell(isCompany);
  if (
    isDash ||
    isShell ||
    pathname === "/account" ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/chat"
  ) {
    return null;
  }
  return children;
}

/** Sayt <main> i: sahifa kirish animatsiyasi bilan. */
export function SiteMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (useIsDashboard()) return children;
  return (
    <main key={pathname} className="ds-page-enter flex-1">
      {children}
    </main>
  );
}
