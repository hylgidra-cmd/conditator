import { getLocale, getTranslations } from "next-intl/server";
import { currentUser } from "@/backend/auth/current-user";
import { AuthCard } from "@/frontend/components/auth/auth-card";
import { LoginForm } from "@/frontend/components/auth/login-form";
import { redirect } from "@/i18n/navigation";

type Props = {
  searchParams: Promise<{
    reset?: string;
    registered?: string;
    email?: string;
    next?: string;
    switch?: string;
  }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { reset, registered, email, next, switch: switchFlag } =
    await searchParams;
  const isSwitch = switchFlag === "1";
  const user = await currentUser();
  if (user && !isSwitch) {
    redirect({ href: "/account", locale: await getLocale() });
  }
  const t = await getTranslations("Auth.login");
  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <LoginForm
        resetDone={reset === "1"}
        registered={registered === "1"}
        email={email}
        nextPath={next}
      />
    </AuthCard>
  );
}
