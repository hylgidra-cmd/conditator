import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { currentUser } from "@/backend/auth/current-user";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import {
  getUserSkillTests,
  listSkillTestCatalog,
} from "@/backend/skill-tests/service";
import { SkillTestsHub } from "@/frontend/components/student/skill-tests-hub";
import { redirect } from "@/i18n/navigation";

export const metadata: Metadata = {
  title: "Skill Tests",
};

export default async function StudentSkillTestsPage() {
  const user = await currentUser();
  const locale = await getLocale();
  if (!user) return redirect({ href: "/login", locale });
  if (user.role !== "STUDENT") return redirect({ href: "/account", locale });

  const langKey: SkillTestLocale =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const [catalog, results] = await Promise.all([
    Promise.resolve(listSkillTestCatalog(langKey)),
    getUserSkillTests(user.id, langKey),
  ]);

  return (
    <SkillTestsHub
      locale={langKey}
      catalog={catalog}
      initialResults={results}
    />
  );
}
