"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { postJson } from "@/backend/client/api";

export function LogoutButton({ className }: { className?: string }) {
  const t = useTranslations("Header");
  const router = useRouter();

  async function onClick() {
    const res = await postJson<{
      ok: boolean;
      switchedToRole?: "STUDENT" | "COMPANY" | "ADMIN";
    }>("/api/auth/logout");
    if (res.ok && res.data.switchedToRole) {
      const target =
        res.data.switchedToRole === "ADMIN"
          ? "/admin"
          : res.data.switchedToRole === "COMPANY"
            ? "/company"
            : "/account";
      router.replace(target);
    } else {
      router.replace("/");
    }
    router.refresh();
  }

  return (
    <button type="button" onClick={onClick} className={className}>
      {t("logout")}
    </button>
  );
}
