// Ruxsat jadvali (rol × endpoint). Shu jadval docs/SECURITY.md dagi jadval bilan bir xil.
// "ok" = ruxsat tekshiruvidan o'tadi (javob 2xx yoki 400/404/409 kabi mantiqiy xato),
// 401/403 = aynan shu status bilan rad etiladi va hech narsa o'zgarmaydi.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as adminAi from "@/app/api/admin/ai/route";
import * as adminApprove from "@/app/api/admin/companies/[id]/approve/route";
import * as adminSubscription from "@/app/api/admin/companies/[id]/subscription/route";
import * as adminCompanies from "@/app/api/admin/companies/route";
import * as adminLogs from "@/app/api/admin/logs/route";
import * as adminStats from "@/app/api/admin/stats/route";
import * as adminUserStatus from "@/app/api/admin/users/[id]/status/route";
import * as adminUsers from "@/app/api/admin/users/route";
import * as forgot from "@/app/api/auth/forgot/route";
import * as login from "@/app/api/auth/login/route";
import * as logout from "@/app/api/auth/logout/route";
import * as register from "@/app/api/auth/register/route";
import * as reset from "@/app/api/auth/reset/route";
import * as publicCompanyLogo from "@/app/api/companies/[id]/logo/route";
import * as companyLogo from "@/app/api/company/me/logo/route";
import * as companyMe from "@/app/api/company/me/route";
import * as cvByIdPdf from "@/app/api/cv/[id]/pdf/route";
import * as cvById from "@/app/api/cv/[id]/route";
import * as cvGenerate from "@/app/api/cv/generate/route";
import * as cvMePdf from "@/app/api/cv/me/pdf/route";
import * as cvMe from "@/app/api/cv/me/route";
import * as cvVisibility from "@/app/api/cv/me/visibility/route";
import * as health from "@/app/api/health/route";
import * as me from "@/app/api/me/route";
import * as decision from "@/app/api/vacancies/[id]/candidates/[cvId]/decision/route";
import * as match from "@/app/api/vacancies/[id]/match/route";
import * as matches from "@/app/api/vacancies/[id]/matches/route";
import * as vacancyById from "@/app/api/vacancies/[id]/route";
import * as vacancies from "@/app/api/vacancies/route";
import * as r_account_privacy from "@/app/api/account/privacy/route";
import * as r_account_profile from "@/app/api/account/profile/route";
import * as r_account_sessions from "@/app/api/account/sessions/route";
import * as r_account_two_factor from "@/app/api/account/two-factor/route";
import * as r_admin_complaints_id from "@/app/api/admin/complaints/[id]/route";
import * as r_admin_payments_id from "@/app/api/admin/payments/[id]/route";
import * as r_admin_personality_id from "@/app/api/admin/personality/[id]/route";
import * as r_admin_personality_questions_id from "@/app/api/admin/personality-questions/[id]/route";
import * as r_admin_personality_questions from "@/app/api/admin/personality-questions/route";
import * as r_admin_personality_settings from "@/app/api/admin/personality-settings/route";
import * as r_admin_personality_types_code from "@/app/api/admin/personality-types/[code]/route";
import * as r_admin_professions_id from "@/app/api/admin/professions/[id]/route";
import * as r_admin_professions_id_skill_template from "@/app/api/admin/professions/[id]/skill-template/route";
import * as r_admin_professions_id_suggestions from "@/app/api/admin/professions/[id]/suggestions/route";
import * as r_admin_professions from "@/app/api/admin/professions/route";
import * as r_admin_readiness_candidates_userId from "@/app/api/admin/readiness/candidates/[userId]/route";
import * as r_admin_readiness_candidates from "@/app/api/admin/readiness/candidates/route";
import * as r_admin_readiness_export from "@/app/api/admin/readiness/export/route";
import * as r_admin_readiness_tree from "@/app/api/admin/readiness/tree/route";
import * as r_admin_skill_templates_export from "@/app/api/admin/skill-templates/export/route";
import * as r_admin_skill_templates_import from "@/app/api/admin/skill-templates/import/route";
import * as r_admin_users_id_professions from "@/app/api/admin/users/[id]/professions/route";
import * as r_admin_vacancies_id from "@/app/api/admin/vacancies/[id]/route";
import * as r_auth_change_password from "@/app/api/auth/change-password/route";
import * as r_auth_login_verify_2fa from "@/app/api/auth/login/verify-2fa/route";
import * as r_candidates_cvId_like from "@/app/api/candidates/[cvId]/like/route";
import * as r_chat_complaints from "@/app/api/chat/complaints/route";
import * as r_chat_conversations_id_messages from "@/app/api/chat/conversations/[id]/messages/route";
import * as r_chat_conversations from "@/app/api/chat/conversations/route";
import * as r_company_account from "@/app/api/company/account/route";
import * as r_company_statistics_professions_id_skills from "@/app/api/company/statistics/professions/[id]/skills/route";
import * as r_company_stats_export from "@/app/api/company/stats/export/route";
import * as r_company_stats from "@/app/api/company/stats/route";
import * as r_company_students_cvId_message from "@/app/api/company/students/[cvId]/message/route";
import * as r_company_students_ai_scan from "@/app/api/company/students/ai-scan/route";
import * as r_company_type_templates_id from "@/app/api/company/type-templates/[id]/route";
import * as r_company_type_templates from "@/app/api/company/type-templates/route";
import * as r_cron_fifteen_days from "@/app/api/cron/fifteen-days/route";
import * as r_cv_id_skill_fit from "@/app/api/cv/[id]/skill-fit/route";
import * as r_cv_ai_about_me from "@/app/api/cv/ai-about-me/route";
import * as r_cv_ai_skills from "@/app/api/cv/ai-skills/route";
import * as r_cv_me_docx from "@/app/api/cv/me/docx/route";
import * as r_cv_me_requests from "@/app/api/cv/me/requests/route";
import * as r_cv_me from "@/app/api/cv/me/route";
import * as r_onboarding_status from "@/app/api/onboarding/status/route";
import * as r_payments_id_receipt from "@/app/api/payments/[id]/receipt/route";
import * as r_payments_checkout from "@/app/api/payments/checkout/route";
import * as r_payments_click from "@/app/api/payments/click/route";
import * as r_payments_manual_submit from "@/app/api/payments/manual-submit/route";
import * as r_payments_payme from "@/app/api/payments/payme/route";
import * as r_payments_test_complete from "@/app/api/payments/test-complete/route";
import * as r_personality_attempts_id_answers from "@/app/api/personality/attempts/[id]/answers/route";
import * as r_personality_attempts_id_finish from "@/app/api/personality/attempts/[id]/finish/route";
import * as r_personality_attempts from "@/app/api/personality/attempts/route";
import * as r_personality_draft from "@/app/api/personality/draft/route";
import * as r_personality_me from "@/app/api/personality/me/route";
import * as r_personality_questions from "@/app/api/personality/questions/route";
import * as r_personality from "@/app/api/personality/route";
import * as r_personality_types from "@/app/api/personality-types/route";
import * as r_professions_id_skill_template from "@/app/api/professions/[id]/skill-template/route";
import * as r_professions from "@/app/api/professions/route";
import * as r_professions_suggestions from "@/app/api/professions/suggestions/route";
import * as r_support_messages_id_image from "@/app/api/support/messages/[id]/image/route";
import * as r_support_threads_id_messages from "@/app/api/support/threads/[id]/messages/route";
import * as r_support_threads from "@/app/api/support/threads/route";
import * as r_vacancies_id_apply from "@/app/api/vacancies/[id]/apply/route";
import * as r_vacancies_id_apply_skill_template from "@/app/api/vacancies/[id]/apply-skill-template/route";
import * as r_vacancies_id_bookmark from "@/app/api/vacancies/[id]/bookmark/route";
import * as r_vacancies_id_candidates_cvId_stage from "@/app/api/vacancies/[id]/candidates/[cvId]/stage/route";
import * as r_vacancies_id from "@/app/api/vacancies/[id]/route";
import * as r_vacancies_id_status from "@/app/api/vacancies/[id]/status/route";
import * as r_vacancies_bookmarks from "@/app/api/vacancies/bookmarks/route";
import { FakeAiProvider } from "@/backend/ai/fake";
import { setAiProviderForTests } from "@/backend/ai/provider";
import { createSession } from "@/backend/auth/session";
import { db } from "@/backend/db";
import {
  getRequest,
  grantPersonality,
  jsonRequest,
  sessionCookie,
} from "./helpers";

type Role = "anon" | "student" | "pending" | "company" | "admin";
export const ROLES: Role[] = ["anon", "student", "pending", "company", "admin"];
// "ok" yoki aniq status (401/403, ochiq webhook/cron uchun boshqa kod ham).
type Expect = "ok" | number;
type Handler = (request: NextRequest, context: never) => Promise<Response>;

const X = "yoq-id"; // mavjud bo'lmagan ID: ruxsat berilgan rol 404 oladi, hech narsa o'zgarmaydi
const ctx = (params: Record<string, string> = {}) =>
  ({ params: Promise.resolve(params) }) as never;
const all = (value: Expect) => ({
  anon: value,
  student: value,
  pending: value,
  company: value,
  admin: value,
});
const PUBLIC = all("ok");
const LOGGED_IN = { ...all("ok"), anon: 401 } as const;
const STUDENT = {
  anon: 401,
  student: "ok",
  pending: 403,
  company: 403,
  admin: 403,
} as const;
const COMPANY = {
  anon: 401,
  student: 403,
  pending: "ok",
  company: "ok",
  admin: 403,
} as const;
const APPROVED = {
  anon: 401,
  student: 403,
  pending: 403,
  company: "ok",
  admin: 403,
} as const;
// Kompaniya statistikasi: tasdiqlangan kompaniya yoki admin.
const APPROVED_OR_ADMIN = {
  anon: 401,
  student: 403,
  pending: 403,
  company: "ok",
  admin: "ok",
} as const;
const ADMIN = {
  anon: 401,
  student: 403,
  pending: 403,
  company: 403,
  admin: "ok",
} as const;

type Row = {
  method: string;
  path: string;
  file: string;
  expect: Record<Role, Expect>;
  call: (cookie: string) => Promise<Response>;
};

const json =
  (method: "POST" | "PUT" | "PATCH", url: string, body: unknown) =>
  (cookie: string) =>
    jsonRequest(url, body, { cookie, method });
const get = (url: string) => (cookie: string) =>
  getRequest(url, cookie || undefined);
const del = (url: string) => (cookie: string) =>
  new NextRequest(`http://localhost:3000${url}`, {
    method: "DELETE",
    headers: {
      "x-forwarded-for": "10.0.0.1",
      ...(cookie ? { cookie } : {}),
    },
  });

function row(
  method: string,
  pathName: string,
  file: string,
  handler: Handler,
  expect: Record<Role, Expect>,
  request: (cookie: string) => NextRequest,
  params: Record<string, string> = {},
): Row {
  return {
    method,
    path: pathName,
    file,
    expect,
    call: (cookie) => handler(request(cookie), ctx(params)),
  };
}

export const ROWS: Row[] = [
  row(
    "GET",
    "/api/health",
    "health",
    health.GET as Handler,
    PUBLIC,
    get("/api/health"),
  ),
  row(
    "POST",
    "/api/auth/register",
    "auth/register",
    register.POST as Handler,
    PUBLIC,
    json("POST", "/api/auth/register", { email: "x" }),
  ),
  row(
    "POST",
    "/api/auth/login",
    "auth/login",
    login.POST as Handler,
    PUBLIC,
    json("POST", "/api/auth/login", { email: "x" }),
  ),
  row(
    "POST",
    "/api/auth/forgot",
    "auth/forgot",
    forgot.POST as Handler,
    PUBLIC,
    json("POST", "/api/auth/forgot", { email: "x" }),
  ),
  row(
    "POST",
    "/api/auth/reset",
    "auth/reset",
    reset.POST as Handler,
    PUBLIC,
    json("POST", "/api/auth/reset", { email: "x" }),
  ),
  row("GET", "/api/me", "me", me.GET as Handler, LOGGED_IN, get("/api/me")),
  row(
    "GET",
    "/api/cv/me",
    "cv/me",
    cvMe.GET as Handler,
    STUDENT,
    get("/api/cv/me"),
  ),
  row(
    "PUT",
    "/api/cv/me",
    "cv/me",
    cvMe.PUT as Handler,
    STUDENT,
    json("PUT", "/api/cv/me", {}),
  ),
  row(
    "PATCH",
    "/api/cv/me/visibility",
    "cv/me/visibility",
    cvVisibility.PATCH as Handler,
    STUDENT,
    json("PATCH", "/api/cv/me/visibility", { isVisible: true }),
  ),
  row(
    "GET",
    "/api/cv/me/pdf",
    "cv/me/pdf",
    cvMePdf.GET as Handler,
    STUDENT,
    get("/api/cv/me/pdf"),
  ),
  row(
    "POST",
    "/api/cv/generate",
    "cv/generate",
    cvGenerate.POST as Handler,
    STUDENT,
    json("POST", "/api/cv/generate", {}),
  ),
  row(
    "GET",
    "/api/cv/:id",
    "cv/[id]",
    cvById.GET as Handler,
    APPROVED,
    get(`/api/cv/${X}`),
    { id: X },
  ),
  row(
    "GET",
    "/api/cv/:id/pdf",
    "cv/[id]/pdf",
    cvByIdPdf.GET as Handler,
    APPROVED,
    get(`/api/cv/${X}/pdf`),
    { id: X },
  ),
  row(
    "GET",
    "/api/company/me",
    "company/me",
    companyMe.GET as Handler,
    COMPANY,
    get("/api/company/me"),
  ),
  row(
    "PUT",
    "/api/company/me",
    "company/me",
    companyMe.PUT as Handler,
    COMPANY,
    json("PUT", "/api/company/me", {}),
  ),
  row(
    "GET",
    "/api/companies/:id/logo",
    "companies/[id]/logo",
    publicCompanyLogo.GET as Handler,
    PUBLIC,
    get(`/api/companies/${X}/logo`),
    { id: X },
  ),
  row(
    "GET",
    "/api/company/me/logo",
    "company/me/logo",
    companyLogo.GET as Handler,
    COMPANY,
    get("/api/company/me/logo"),
  ),
  row(
    "POST",
    "/api/company/me/logo",
    "company/me/logo",
    companyLogo.POST as Handler,
    COMPANY,
    json("POST", "/api/company/me/logo", {}),
  ),
  row(
    "DELETE",
    "/api/company/me/logo",
    "company/me/logo",
    companyLogo.DELETE as Handler,
    COMPANY,
    (cookie) =>
      jsonRequest(
        "/api/company/me/logo",
        {},
        { cookie, method: "DELETE" as never },
      ),
  ),
  row(
    "GET",
    "/api/vacancies",
    "vacancies",
    vacancies.GET as Handler,
    COMPANY,
    get("/api/vacancies"),
  ),
  row(
    "POST",
    "/api/vacancies",
    "vacancies",
    vacancies.POST as Handler,
    COMPANY,
    json("POST", "/api/vacancies", {}),
  ),
  row(
    "GET",
    "/api/vacancies/:id",
    "vacancies/[id]",
    vacancyById.GET as Handler,
    COMPANY,
    get(`/api/vacancies/${X}`),
    { id: X },
  ),
  row(
    "PUT",
    "/api/vacancies/:id",
    "vacancies/[id]",
    vacancyById.PUT as Handler,
    COMPANY,
    json("PUT", `/api/vacancies/${X}`, {}),
    { id: X },
  ),
  row(
    "POST",
    "/api/vacancies/:id/match",
    "vacancies/[id]/match",
    match.POST as Handler,
    APPROVED,
    json("POST", `/api/vacancies/${X}/match`, { locale: "uz" }),
    { id: X },
  ),
  row(
    "GET",
    "/api/vacancies/:id/matches",
    "vacancies/[id]/matches",
    matches.GET as Handler,
    APPROVED,
    get(`/api/vacancies/${X}/matches`),
    { id: X },
  ),
  row(
    "PUT",
    "/api/vacancies/:id/candidates/:cvId/decision",
    "vacancies/[id]/candidates/[cvId]/decision",
    decision.PUT as Handler,
    APPROVED,
    json("PUT", `/api/vacancies/${X}/candidates/${X}/decision`, {
      decision: "SELECTED",
    }),
    { id: X, cvId: X },
  ),
  row(
    "GET",
    "/api/admin/stats",
    "admin/stats",
    adminStats.GET as Handler,
    ADMIN,
    get("/api/admin/stats"),
  ),
  row(
    "GET",
    "/api/admin/users",
    "admin/users",
    adminUsers.GET as Handler,
    ADMIN,
    get("/api/admin/users"),
  ),
  row(
    "PATCH",
    "/api/admin/users/:id/status",
    "admin/users/[id]/status",
    adminUserStatus.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/users/${X}/status`, { status: "BLOCKED" }),
    { id: X },
  ),
  row(
    "GET",
    "/api/admin/companies",
    "admin/companies",
    adminCompanies.GET as Handler,
    ADMIN,
    get("/api/admin/companies"),
  ),
  row(
    "PATCH",
    "/api/admin/companies/:id/approve",
    "admin/companies/[id]/approve",
    adminApprove.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/companies/${X}/approve`, { approved: true }),
    { id: X },
  ),
  row(
    "PATCH",
    "/api/admin/companies/:id/subscription",
    "admin/companies/[id]/subscription",
    adminSubscription.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/companies/${X}/subscription`, { until: null }),
    { id: X },
  ),
  row(
    "GET",
    "/api/admin/ai",
    "admin/ai",
    adminAi.GET as Handler,
    ADMIN,
    get("/api/admin/ai"),
  ),
  row(
    "PUT",
    "/api/admin/ai",
    "admin/ai",
    adminAi.PUT as Handler,
    ADMIN,
    json("PUT", "/api/admin/ai", { limitUsd: "x" }),
  ),
  row(
    "GET",
    "/api/admin/logs",
    "admin/logs",
    adminLogs.GET as Handler,
    ADMIN,
    get("/api/admin/logs"),
  ),
  // --- 2026-12 pentest: qolgan barcha endpointlar (mavjud bo'lmagan ID, bo'sh tana) ---
  row(
    "PATCH",
    "/api/account/privacy",
    "account/privacy",
    r_account_privacy.PATCH as Handler,
    STUDENT,
    json("PATCH", `/api/account/privacy`, {}),
  ),
  row(
    "PATCH",
    "/api/account/profile",
    "account/profile",
    r_account_profile.PATCH as Handler,
    LOGGED_IN,
    json("PATCH", `/api/account/profile`, {}),
  ),
  row(
    "GET",
    "/api/account/sessions",
    "account/sessions",
    r_account_sessions.GET as Handler,
    LOGGED_IN,
    get(`/api/account/sessions`),
  ),
  row(
    "DELETE",
    "/api/account/sessions",
    "account/sessions",
    r_account_sessions.DELETE as Handler,
    LOGGED_IN,
    del(`/api/account/sessions`),
  ),
  row(
    "PATCH",
    "/api/account/two-factor",
    "account/two-factor",
    r_account_two_factor.PATCH as Handler,
    LOGGED_IN,
    json("PATCH", `/api/account/two-factor`, {}),
  ),
  row(
    "PATCH",
    "/api/admin/complaints/:id",
    "admin/complaints/[id]",
    r_admin_complaints_id.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/complaints/${X}`, {}),
    { id: X },
  ),
  row(
    "PATCH",
    "/api/admin/payments/:id",
    "admin/payments/[id]",
    r_admin_payments_id.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/payments/${X}`, {}),
    { id: X },
  ),
  row(
    "PATCH",
    "/api/admin/personality/:id",
    "admin/personality/[id]",
    r_admin_personality_id.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/personality/${X}`, {}),
    { id: X },
  ),
  row(
    "PATCH",
    "/api/admin/personality-questions/:id",
    "admin/personality-questions/[id]",
    r_admin_personality_questions_id.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/personality-questions/${X}`, {}),
    { id: X },
  ),
  row(
    "DELETE",
    "/api/admin/personality-questions/:id",
    "admin/personality-questions/[id]",
    r_admin_personality_questions_id.DELETE as Handler,
    ADMIN,
    del(`/api/admin/personality-questions/${X}`),
    { id: X },
  ),
  row(
    "GET",
    "/api/admin/personality-questions",
    "admin/personality-questions",
    r_admin_personality_questions.GET as Handler,
    ADMIN,
    get(`/api/admin/personality-questions`),
  ),
  row(
    "POST",
    "/api/admin/personality-questions",
    "admin/personality-questions",
    r_admin_personality_questions.POST as Handler,
    ADMIN,
    json("POST", `/api/admin/personality-questions`, {}),
  ),
  row(
    "GET",
    "/api/admin/personality-settings",
    "admin/personality-settings",
    r_admin_personality_settings.GET as Handler,
    ADMIN,
    get(`/api/admin/personality-settings`),
  ),
  row(
    "PATCH",
    "/api/admin/personality-settings",
    "admin/personality-settings",
    r_admin_personality_settings.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/personality-settings`, {}),
  ),
  row(
    "PATCH",
    "/api/admin/personality-types/:code",
    "admin/personality-types/[code]",
    r_admin_personality_types_code.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/personality-types/${X}`, {}),
    { code: X },
  ),
  row(
    "PATCH",
    "/api/admin/professions/:id",
    "admin/professions/[id]",
    r_admin_professions_id.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/professions/${X}`, {}),
    { id: X },
  ),
  row(
    "DELETE",
    "/api/admin/professions/:id",
    "admin/professions/[id]",
    r_admin_professions_id.DELETE as Handler,
    ADMIN,
    del(`/api/admin/professions/${X}`),
    { id: X },
  ),
  row(
    "GET",
    "/api/admin/professions/:id/skill-template",
    "admin/professions/[id]/skill-template",
    r_admin_professions_id_skill_template.GET as Handler,
    ADMIN,
    get(`/api/admin/professions/${X}/skill-template`),
    { id: X },
  ),
  row(
    "PUT",
    "/api/admin/professions/:id/skill-template",
    "admin/professions/[id]/skill-template",
    r_admin_professions_id_skill_template.PUT as Handler,
    ADMIN,
    json("PUT", `/api/admin/professions/${X}/skill-template`, {}),
    { id: X },
  ),
  row(
    "PATCH",
    "/api/admin/professions/:id/suggestions",
    "admin/professions/[id]/suggestions",
    r_admin_professions_id_suggestions.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/professions/${X}/suggestions`, {}),
    { id: X },
  ),
  row(
    "GET",
    "/api/admin/professions",
    "admin/professions",
    r_admin_professions.GET as Handler,
    ADMIN,
    get(`/api/admin/professions`),
  ),
  row(
    "POST",
    "/api/admin/professions",
    "admin/professions",
    r_admin_professions.POST as Handler,
    ADMIN,
    json("POST", `/api/admin/professions`, {}),
  ),
  row(
    "GET",
    "/api/admin/readiness/candidates/:userId",
    "admin/readiness/candidates/[userId]",
    r_admin_readiness_candidates_userId.GET as Handler,
    ADMIN,
    get(`/api/admin/readiness/candidates/${X}`),
    { userId: X },
  ),
  row(
    "GET",
    "/api/admin/readiness/candidates",
    "admin/readiness/candidates",
    r_admin_readiness_candidates.GET as Handler,
    ADMIN,
    get(`/api/admin/readiness/candidates`),
  ),
  row(
    "GET",
    "/api/admin/readiness/export",
    "admin/readiness/export",
    r_admin_readiness_export.GET as Handler,
    ADMIN,
    get(`/api/admin/readiness/export`),
  ),
  row(
    "GET",
    "/api/admin/readiness/tree",
    "admin/readiness/tree",
    r_admin_readiness_tree.GET as Handler,
    ADMIN,
    get(`/api/admin/readiness/tree`),
  ),
  row(
    "GET",
    "/api/admin/skill-templates/export",
    "admin/skill-templates/export",
    r_admin_skill_templates_export.GET as Handler,
    ADMIN,
    get(`/api/admin/skill-templates/export`),
  ),
  row(
    "POST",
    "/api/admin/skill-templates/import",
    "admin/skill-templates/import",
    r_admin_skill_templates_import.POST as Handler,
    ADMIN,
    json("POST", `/api/admin/skill-templates/import`, {}),
  ),
  row(
    "POST",
    "/api/admin/users/:id/professions",
    "admin/users/[id]/professions",
    r_admin_users_id_professions.POST as Handler,
    ADMIN,
    json("POST", `/api/admin/users/${X}/professions`, {}),
    { id: X },
  ),
  row(
    "PATCH",
    "/api/admin/vacancies/:id",
    "admin/vacancies/[id]",
    r_admin_vacancies_id.PATCH as Handler,
    ADMIN,
    json("PATCH", `/api/admin/vacancies/${X}`, {}),
    { id: X },
  ),
  row(
    "DELETE",
    "/api/admin/vacancies/:id",
    "admin/vacancies/[id]",
    r_admin_vacancies_id.DELETE as Handler,
    ADMIN,
    del(`/api/admin/vacancies/${X}`),
    { id: X },
  ),
  row(
    "POST",
    "/api/auth/change-password",
    "auth/change-password",
    r_auth_change_password.POST as Handler,
    LOGGED_IN,
    json("POST", `/api/auth/change-password`, {}),
  ),
  row(
    "POST",
    "/api/auth/login/verify-2fa",
    "auth/login/verify-2fa",
    r_auth_login_verify_2fa.POST as Handler,
    PUBLIC,
    json("POST", `/api/auth/login/verify-2fa`, {}),
  ),
  row(
    "POST",
    "/api/candidates/:cvId/like",
    "candidates/[cvId]/like",
    r_candidates_cvId_like.POST as Handler,
    APPROVED,
    json("POST", `/api/candidates/${X}/like`, {}),
    { cvId: X },
  ),
  row(
    "POST",
    "/api/chat/complaints",
    "chat/complaints",
    r_chat_complaints.POST as Handler,
    LOGGED_IN,
    json("POST", `/api/chat/complaints`, {}),
  ),
  row(
    "GET",
    "/api/chat/conversations/:id/messages",
    "chat/conversations/[id]/messages",
    r_chat_conversations_id_messages.GET as Handler,
    LOGGED_IN,
    get(`/api/chat/conversations/${X}/messages`),
    { id: X },
  ),
  row(
    "POST",
    "/api/chat/conversations/:id/messages",
    "chat/conversations/[id]/messages",
    r_chat_conversations_id_messages.POST as Handler,
    LOGGED_IN,
    json("POST", `/api/chat/conversations/${X}/messages`, {}),
    { id: X },
  ),
  row(
    "GET",
    "/api/chat/conversations",
    "chat/conversations",
    r_chat_conversations.GET as Handler,
    LOGGED_IN,
    get(`/api/chat/conversations`),
  ),
  row(
    "PATCH",
    "/api/company/account",
    "company/account",
    r_company_account.PATCH as Handler,
    COMPANY,
    json("PATCH", `/api/company/account`, {}),
  ),
  row(
    "GET",
    "/api/company/statistics/professions/:id/skills",
    "company/statistics/professions/[id]/skills",
    r_company_statistics_professions_id_skills.GET as Handler,
    APPROVED,
    get(`/api/company/statistics/professions/${X}/skills`),
    { id: X },
  ),
  row(
    "GET",
    "/api/company/stats/export",
    "company/stats/export",
    r_company_stats_export.GET as Handler,
    APPROVED_OR_ADMIN,
    get(`/api/company/stats/export`),
  ),
  row(
    "GET",
    "/api/company/stats",
    "company/stats",
    r_company_stats.GET as Handler,
    APPROVED_OR_ADMIN,
    get(`/api/company/stats`),
  ),
  row(
    "POST",
    "/api/company/students/:cvId/message",
    "company/students/[cvId]/message",
    r_company_students_cvId_message.POST as Handler,
    APPROVED,
    json("POST", `/api/company/students/${X}/message`, {}),
    { cvId: X },
  ),
  row(
    "POST",
    "/api/company/students/ai-scan",
    "company/students/ai-scan",
    r_company_students_ai_scan.POST as Handler,
    APPROVED,
    json("POST", `/api/company/students/ai-scan`, {}),
  ),
  row(
    "DELETE",
    "/api/company/type-templates/:id",
    "company/type-templates/[id]",
    r_company_type_templates_id.DELETE as Handler,
    APPROVED,
    del(`/api/company/type-templates/${X}`),
    { id: X },
  ),
  row(
    "GET",
    "/api/company/type-templates",
    "company/type-templates",
    r_company_type_templates.GET as Handler,
    APPROVED,
    get(`/api/company/type-templates`),
  ),
  row(
    "POST",
    "/api/company/type-templates",
    "company/type-templates",
    r_company_type_templates.POST as Handler,
    APPROVED,
    json("POST", `/api/company/type-templates`, {}),
  ),
  row(
    "GET",
    "/api/cron/fifteen-days",
    "cron/fifteen-days",
    r_cron_fifteen_days.GET as Handler,
    all(403),
    get(`/api/cron/fifteen-days`),
  ),
  row(
    "POST",
    "/api/cron/fifteen-days",
    "cron/fifteen-days",
    r_cron_fifteen_days.POST as Handler,
    all(403),
    json("POST", `/api/cron/fifteen-days`, {}),
  ),
  row(
    "GET",
    "/api/cv/:id/skill-fit",
    "cv/[id]/skill-fit",
    r_cv_id_skill_fit.GET as Handler,
    LOGGED_IN,
    get(`/api/cv/${X}/skill-fit`),
    { id: X },
  ),
  row(
    "POST",
    "/api/cv/ai-about-me",
    "cv/ai-about-me",
    r_cv_ai_about_me.POST as Handler,
    STUDENT,
    json("POST", `/api/cv/ai-about-me`, {}),
  ),
  row(
    "POST",
    "/api/cv/ai-skills",
    "cv/ai-skills",
    r_cv_ai_skills.POST as Handler,
    STUDENT,
    json("POST", `/api/cv/ai-skills`, {}),
  ),
  row(
    "GET",
    "/api/cv/me/docx",
    "cv/me/docx",
    r_cv_me_docx.GET as Handler,
    STUDENT,
    get(`/api/cv/me/docx`),
  ),
  row(
    "GET",
    "/api/cv/me/requests",
    "cv/me/requests",
    r_cv_me_requests.GET as Handler,
    STUDENT,
    get(`/api/cv/me/requests`),
  ),
  row(
    "DELETE",
    "/api/cv/me",
    "cv/me",
    r_cv_me.DELETE as Handler,
    STUDENT,
    del(`/api/cv/me`),
  ),
  row(
    "GET",
    "/api/onboarding/status",
    "onboarding/status",
    r_onboarding_status.GET as Handler,
    STUDENT,
    get(`/api/onboarding/status`),
  ),
  row(
    "GET",
    "/api/payments/:id/receipt",
    "payments/[id]/receipt",
    r_payments_id_receipt.GET as Handler,
    LOGGED_IN,
    get(`/api/payments/${X}/receipt`),
    { id: X },
  ),
  row(
    "POST",
    "/api/payments/checkout",
    "payments/checkout",
    r_payments_checkout.POST as Handler,
    LOGGED_IN,
    json("POST", `/api/payments/checkout`, {}),
  ),
  row(
    "POST",
    "/api/payments/click",
    "payments/click",
    r_payments_click.POST as Handler,
    all(503),
    json("POST", `/api/payments/click`, {}),
  ),
  row(
    "POST",
    "/api/payments/manual-submit",
    "payments/manual-submit",
    r_payments_manual_submit.POST as Handler,
    LOGGED_IN,
    json("POST", `/api/payments/manual-submit`, {}),
  ),
  row(
    "POST",
    "/api/payments/payme",
    "payments/payme",
    r_payments_payme.POST as Handler,
    PUBLIC,
    json("POST", `/api/payments/payme`, {}),
  ),
  row(
    "GET",
    "/api/payments/test-complete",
    "payments/test-complete",
    r_payments_test_complete.GET as Handler,
    all(403),
    get(`/api/payments/test-complete`),
  ),
  row(
    "PUT",
    "/api/personality/attempts/:id/answers",
    "personality/attempts/[id]/answers",
    r_personality_attempts_id_answers.PUT as Handler,
    STUDENT,
    json("PUT", `/api/personality/attempts/${X}/answers`, {}),
    { id: X },
  ),
  row(
    "POST",
    "/api/personality/attempts/:id/finish",
    "personality/attempts/[id]/finish",
    r_personality_attempts_id_finish.POST as Handler,
    STUDENT,
    json("POST", `/api/personality/attempts/${X}/finish`, {}),
    { id: X },
  ),
  row(
    "POST",
    "/api/personality/attempts",
    "personality/attempts",
    r_personality_attempts.POST as Handler,
    STUDENT,
    json("POST", `/api/personality/attempts`, {}),
  ),
  row(
    "PUT",
    "/api/personality/draft",
    "personality/draft",
    r_personality_draft.PUT as Handler,
    STUDENT,
    json("PUT", `/api/personality/draft`, {}),
  ),
  row(
    "GET",
    "/api/personality/me",
    "personality/me",
    r_personality_me.GET as Handler,
    STUDENT,
    get(`/api/personality/me`),
  ),
  row(
    "DELETE",
    "/api/personality/me",
    "personality/me",
    r_personality_me.DELETE as Handler,
    STUDENT,
    del(`/api/personality/me`),
  ),
  row(
    "GET",
    "/api/personality/questions",
    "personality/questions",
    r_personality_questions.GET as Handler,
    STUDENT,
    get(`/api/personality/questions`),
  ),
  row(
    "POST",
    "/api/personality",
    "personality",
    r_personality.POST as Handler,
    STUDENT,
    json("POST", `/api/personality`, {}),
  ),
  row(
    "GET",
    "/api/personality-types",
    "personality-types",
    r_personality_types.GET as Handler,
    PUBLIC,
    get(`/api/personality-types`),
  ),
  row(
    "GET",
    "/api/professions/:id/skill-template",
    "professions/[id]/skill-template",
    r_professions_id_skill_template.GET as Handler,
    PUBLIC,
    get(`/api/professions/${X}/skill-template`),
    { id: X },
  ),
  row(
    "GET",
    "/api/professions",
    "professions",
    r_professions.GET as Handler,
    PUBLIC,
    get(`/api/professions`),
  ),
  row(
    "GET",
    "/api/professions/suggestions",
    "professions/suggestions",
    r_professions_suggestions.GET as Handler,
    PUBLIC,
    get(`/api/professions/suggestions`),
  ),
  row(
    "GET",
    "/api/support/messages/:id/image",
    "support/messages/[id]/image",
    r_support_messages_id_image.GET as Handler,
    LOGGED_IN,
    get(`/api/support/messages/${X}/image`),
    { id: X },
  ),
  row(
    "GET",
    "/api/support/threads/:id/messages",
    "support/threads/[id]/messages",
    r_support_threads_id_messages.GET as Handler,
    LOGGED_IN,
    get(`/api/support/threads/${X}/messages`),
    { id: X },
  ),
  row(
    "POST",
    "/api/support/threads/:id/messages",
    "support/threads/[id]/messages",
    r_support_threads_id_messages.POST as Handler,
    LOGGED_IN,
    json("POST", `/api/support/threads/${X}/messages`, {}),
    { id: X },
  ),
  row(
    "GET",
    "/api/support/threads",
    "support/threads",
    r_support_threads.GET as Handler,
    LOGGED_IN,
    get(`/api/support/threads`),
  ),
  row(
    "POST",
    "/api/vacancies/:id/apply",
    "vacancies/[id]/apply",
    r_vacancies_id_apply.POST as Handler,
    STUDENT,
    json("POST", `/api/vacancies/${X}/apply`, {}),
    { id: X },
  ),
  row(
    "POST",
    "/api/vacancies/:id/apply-skill-template",
    "vacancies/[id]/apply-skill-template",
    r_vacancies_id_apply_skill_template.POST as Handler,
    APPROVED,
    json("POST", `/api/vacancies/${X}/apply-skill-template`, {}),
    { id: X },
  ),
  row(
    "POST",
    "/api/vacancies/:id/bookmark",
    "vacancies/[id]/bookmark",
    r_vacancies_id_bookmark.POST as Handler,
    LOGGED_IN,
    json("POST", `/api/vacancies/${X}/bookmark`, {}),
    { id: X },
  ),
  row(
    "DELETE",
    "/api/vacancies/:id/bookmark",
    "vacancies/[id]/bookmark",
    r_vacancies_id_bookmark.DELETE as Handler,
    LOGGED_IN,
    del(`/api/vacancies/${X}/bookmark`),
    { id: X },
  ),
  row(
    "POST",
    "/api/vacancies/:id/candidates/:cvId/stage",
    "vacancies/[id]/candidates/[cvId]/stage",
    r_vacancies_id_candidates_cvId_stage.POST as Handler,
    APPROVED,
    json("POST", `/api/vacancies/${X}/candidates/${X}/stage`, {}),
    { id: X, cvId: X },
  ),
  row(
    "DELETE",
    "/api/vacancies/:id",
    "vacancies/[id]",
    r_vacancies_id.DELETE as Handler,
    COMPANY,
    del(`/api/vacancies/${X}`),
    { id: X },
  ),
  row(
    "PATCH",
    "/api/vacancies/:id/status",
    "vacancies/[id]/status",
    r_vacancies_id_status.PATCH as Handler,
    COMPANY,
    json("PATCH", `/api/vacancies/${X}/status`, {}),
    { id: X },
  ),
  row(
    "GET",
    "/api/vacancies/bookmarks",
    "vacancies/bookmarks",
    r_vacancies_bookmarks.GET as Handler,
    LOGGED_IN,
    get(`/api/vacancies/bookmarks`),
  ),
  // Oxirida: sessiyani o'chiradi.
  row(
    "POST",
    "/api/auth/logout",
    "auth/logout",
    logout.POST as Handler,
    PUBLIC,
    json("POST", "/api/auth/logout", {}),
  ),
];

async function cookieFor(role: Exclude<Role, "anon">) {
  const user = await db.user.create({
    data: {
      email: `${role}@test.local`,
      passwordHash: "x",
      role:
        role === "student" ? "STUDENT" : role === "admin" ? "ADMIN" : "COMPANY",
      emailVerifiedAt: new Date(),
    },
  });
  if (role === "pending" || role === "company")
    await db.company.create({
      data: {
        userId: user.id,
        approval: role === "company" ? "APPROVED" : "PENDING",
        subscriptionUntil: new Date(Date.now() + 86_400_000),
      },
    });
  // CV va AI endpointlari shaxsiyat natijasini talab qiladi: talabaning to'liq huquqi tekshirilsin.
  if (role === "student") await grantPersonality({ userId: user.id });
  const response = NextResponse.json({});
  await createSession(response, user.id);
  return sessionCookie(response)!;
}

beforeEach(() =>
  setAiProviderForTests(
    new FakeAiProvider([new Error("AI chaqirilmasligi kerak")]),
  ),
);
afterEach(() => setAiProviderForTests(undefined));

describe("ruxsat jadvali: rol × endpoint", () => {
  it("jadvalda src/app/api dagi barcha endpoint va metodlar bor", () => {
    const apiDir = path.join(process.cwd(), "src/app/api");
    const found: string[] = [];
    (function walk(dir: string) {
      for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (name === "route.ts") {
          const rel = path.relative(apiDir, dir);
          const source = readFileSync(full, "utf8");
          for (const m of source.matchAll(
            /export (?:const|async function|function) (GET|POST|PUT|PATCH|DELETE)\b/g,
          ))
            found.push(`${m[1]} ${rel}`);
        }
      }
    })(apiDir);
    expect(ROWS.map((r) => `${r.method} ${r.file}`).sort()).toEqual(
      found.sort(),
    );
  });

  it.each(ROLES)("%s: har endpointda kutilgan javob", async (role) => {
    const cookie = role === "anon" ? "" : await cookieFor(role);
    const mismatches: string[] = [];
    for (const r of ROWS) {
      const res = await r.call(cookie);
      const expected = r.expect[role];
      const ok =
        expected === "ok"
          ? res.status !== 401 && res.status !== 403 && res.status < 500
          : res.status === expected;
      if (!ok)
        mismatches.push(
          `${r.method} ${r.path}: kutilgan ${expected}, keldi ${res.status}`,
        );
    }
    expect(mismatches).toEqual([]);
    // Rad etilgan so'rovlar hech narsa yaratmadi va AI chaqirilmadi.
    expect(await db.vacancy.count()).toBe(0);
    expect(await db.aiLog.count()).toBe(0);
    expect(await db.adminLog.count()).toBe(0);
  });
});
