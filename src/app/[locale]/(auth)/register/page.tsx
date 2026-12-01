import { getLocale, getTranslations } from "next-intl/server";
import { currentUser } from "@/backend/auth/current-user";
import { AuthCard } from "@/frontend/components/auth/auth-card";
import { RegisterForm } from "@/frontend/components/auth/register-form";
import { redirect } from "@/i18n/navigation";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; switch?: string }>;
}) {
  const { role, switch: switchFlag } = await searchParams;
  const isSwitch = switchFlag === "1";
  const user = await currentUser();
  if (user && !isSwitch) {
    redirect({ href: "/account", locale: await getLocale() });
  }
  const t = await getTranslations("Auth.register");
  const defaultRole = role === "COMPANY" ? "COMPANY" : "STUDENT";
  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <RegisterForm defaultRole={defaultRole} isSwitch={isSwitch} />
    </AuthCard>
  );
}
