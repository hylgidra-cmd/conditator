type AdminNavKey =
  | "dashboard"
  | "users"
  | "companies"
  | "vacancies"
  | "readiness"
  | "skillTemplates"
  | "complaints"
  | "payments"
  | "support";

/** Navigation is rendered once by AdminStudioShell in admin/layout.tsx. */
export async function AdminNav({ active }: { active: AdminNavKey }) {
  void active;
  return null;
}
