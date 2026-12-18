"use client";

import type { VacancyStatus } from "@prisma/client";
import { useState } from "react";
import { requestJson } from "@/backend/client/api";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { Link, useRouter } from "@/i18n/navigation";

export type HrVacancyTableRow = {
  id: string;
  title: string;
  subtitle: string;
  status: VacancyStatus;
  applicationsCount: number;
  matchedCount: number;
  candidatesNeeded: number;
  createdDate: string;
};

const COPY: Record<
  SkillTestLocale,
  {
    all: string;
    active: string;
    paused: string;
    closed: string;
    searchPlaceholder: string;
    colVacancy: string;
    colStatus: string;
    colApps: string;
    colMatched: string;
    colPosted: string;
    btnCandidates: string;
    btnEdit: string;
    btnPause: string;
    btnActivate: string;
    btnClose: string;
    btnCopy: string;
    emptyTitle: string;
    emptyDesc: string;
    postBtn: string;
  }
> = {
  uz: {
    all: "Hammasi",
    active: "Faol",
    paused: "To'xtatilgan",
    closed: "Yopilgan",
    searchPlaceholder: "Vakansiya qidirish",
    colVacancy: "Vakansiya",
    colStatus: "Holati",
    colApps: "Arizalar",
    colMatched: "Mos nomzodlar",
    colPosted: "Joylangan",
    btnCandidates: "Nomzodlar",
    btnEdit: "Tahrirlash",
    btnPause: "To'xtatish",
    btnActivate: "Faollashtirish",
    btnClose: "Yopish",
    btnCopy: "Nusxa olish",
    emptyTitle: "Hali vakansiya joylanmagan",
    emptyDesc: "Nomzodlarni ko'rish uchun birinchi vakansiyangizni joylang.",
    postBtn: "+ Vakansiya joylash",
  },
  kk: {
    all: "Barlıǵı",
    active: "Aktiv",
    paused: "Toqtatılǵan",
    closed: "Jabılǵan",
    searchPlaceholder: "Vakansiya izlew",
    colVacancy: "Vakansiya",
    colStatus: "Jaǵdayı",
    colApps: "Arzalar",
    colMatched: "Sáykes candidatorlar",
    colPosted: "Jaylastırılǵan",
    btnCandidates: "Candidatorlar",
    btnEdit: "Ózgertiw",
    btnPause: "Toqtatıw",
    btnActivate: "Aktivlestiriw",
    btnClose: "Jabıw",
    btnCopy: "Kóshirme alıw",
    emptyTitle: "Házirshe vakansiya jaylastırılmaǵan",
    emptyDesc: "Candidatorlardı kóriw ushın birinshi vakansiyańızdı jaylastırıń.",
    postBtn: "+ Vakansiya jaylastırıw",
  },
  ru: {
    all: "Все",
    active: "Активна",
    paused: "Приостановлена",
    closed: "Закрыта",
    searchPlaceholder: "Поиск вакансии",
    colVacancy: "Вакансия",
    colStatus: "Статус",
    colApps: "Отклики",
    colMatched: "Подходящие",
    colPosted: "Опубликована",
    btnCandidates: "Кандидаты",
    btnEdit: "Изменить",
    btnPause: "Пауза",
    btnActivate: "Активировать",
    btnClose: "Закрыть",
    btnCopy: "Копировать",
    emptyTitle: "Вакансий пока нет",
    emptyDesc: "Опубликуйте первую вакансию, чтобы видеть подходящих кандидатов.",
    postBtn: "+ Новая вакансия",
  },
  en: {
    all: "All",
    active: "Active",
    paused: "Paused",
    closed: "Closed",
    searchPlaceholder: "Search vacancy",
    colVacancy: "Vacancy",
    colStatus: "Status",
    colApps: "Applications",
    colMatched: "Matched",
    colPosted: "Posted",
    btnCandidates: "Candidators",
    btnEdit: "Edit",
    btnPause: "Pause",
    btnActivate: "Activate",
    btnClose: "Close",
    btnCopy: "Copy",
    emptyTitle: "No vacancies posted yet",
    emptyDesc: "Publish your first vacancy to view matching candidates.",
    postBtn: "+ Post vacancy",
  },
};

export function HrVacanciesBoard({
  locale,
  initialRows,
}: {
  locale: SkillTestLocale;
  initialRows: HrVacancyTableRow[];
}) {
  const c = COPY[locale];
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [tab, setTab] = useState<"ALL" | "ACTIVE" | "PAUSED" | "CLOSED">("ALL");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const countActive = rows.filter((r) => r.status === "ACTIVE").length;
  const countPaused = rows.filter((r) => r.status === "PAUSED").length;
  const countClosed = rows.filter(
    (r) => r.status === "CLOSED" || r.status === "CANCELLED",
  ).length;

  const filtered = rows.filter((r) => {
    if (tab === "ACTIVE" && r.status !== "ACTIVE") return false;
    if (tab === "PAUSED" && r.status !== "PAUSED") return false;
    if (tab === "CLOSED" && r.status !== "CLOSED" && r.status !== "CANCELLED")
      return false;
    if (
      query.trim() &&
      !`${r.title} ${r.subtitle}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  async function updateStatus(id: string, nextStatus: "ACTIVE" | "PAUSED" | "CLOSED") {
    setBusyId(id);
    const res = await requestJson<{ ok: boolean }>(
      "PATCH",
      `/api/vacancies/${encodeURIComponent(id)}/status`,
      { status: nextStatus },
    );
    setBusyId(null);
    if (res.ok) {
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)),
      );
      router.refresh();
    }
  }

  function statusBadge(status: VacancyStatus) {
    if (status === "ACTIVE") {
      return (
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
          {c.active}
        </span>
      );
    }
    if (status === "PAUSED") {
      return (
        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
          {c.paused}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-[#f0eae4] px-2.5 py-0.5 text-[11px] font-bold text-[#6b635c]">
        {c.closed}
      </span>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-3xl border border-[#ece6e0] bg-white p-12 text-center shadow-xs">
        <h2 className="text-lg font-extrabold text-[#1c1917]">{c.emptyTitle}</h2>
        <p className="mt-1.5 text-sm text-[#6b635c]">{c.emptyDesc}</p>
        <Link
          href="/company/vacancies/new"
          className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-[#1c1917] px-5 text-xs font-extrabold text-white transition hover:bg-[#332e2b]"
        >
          {c.postBtn}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["ALL", `${c.all} (${rows.length})`],
              ["ACTIVE", `${c.active} (${countActive})`],
              ["PAUSED", `${c.paused} (${countPaused})`],
              ["CLOSED", `${c.closed} (${countClosed})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                tab === key
                  ? "bg-[#1c1917] text-white"
                  : "border border-[#e5ddd6] bg-white text-[#57504a] hover:bg-[#f5f0eb]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={c.searchPlaceholder}
          className="h-9 w-full rounded-xl border border-[#e5ddd6] bg-white px-3 text-xs font-medium text-[#1c1917] outline-none focus:border-[#f05a12] sm:w-60"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#ece6e0] bg-white shadow-xs">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="border-b border-[#f0eae4] bg-[#fcfaf8] text-[11px] font-bold text-[#8c847e]">
            <tr>
              <th className="px-4 py-3">{c.colVacancy}</th>
              <th className="px-3 py-3">{c.colStatus}</th>
              <th className="px-3 py-3">{c.colApps}</th>
              <th className="px-3 py-3">{c.colMatched}</th>
              <th className="px-3 py-3">{c.colPosted}</th>
              <th className="px-4 py-3 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f2ece6]">
            {filtered.map((row) => (
              <tr key={row.id} className="hover:bg-[#fcfaf8]">
                <td className="px-4 py-3.5">
                  <p className="text-sm font-extrabold text-[#1c1917]">
                    {row.title}
                  </p>
                  {row.subtitle ? (
                    <p className="mt-0.5 text-[11px] text-[#787069]">
                      {row.subtitle}
                    </p>
                  ) : null}
                </td>
                <td className="px-3 py-3.5">{statusBadge(row.status)}</td>
                <td className="px-3 py-3.5 font-bold text-[#1c1917] tabular-nums">
                  {row.applicationsCount}
                </td>
                <td className="px-3 py-3.5 font-bold text-[#1c1917] tabular-nums">
                  {row.status === "CLOSED" || row.status === "CANCELLED"
                    ? "—"
                    : `${row.matchedCount} / ${row.candidatesNeeded}`}
                </td>
                <td className="px-3 py-3.5 text-[#787069] tabular-nums">
                  {row.createdDate}
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                    <Link
                      href={`/company/students?vacancyId=${row.id}`}
                      className="rounded-lg border border-[#e5ddd6] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1c1917] hover:border-[#f05a12]"
                    >
                      {c.btnCandidates}
                    </Link>
                    <Link
                      href={`/company/vacancies/${row.id}`}
                      className="rounded-lg border border-[#e5ddd6] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1c1917] hover:bg-[#faf8f6]"
                    >
                      {c.btnEdit}
                    </Link>
                    {row.status === "ACTIVE" ? (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => void updateStatus(row.id, "PAUSED")}
                        className="cursor-pointer rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      >
                        {c.btnPause}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => void updateStatus(row.id, "ACTIVE")}
                        className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        {c.btnActivate}
                      </button>
                    )}
                    {row.status !== "CLOSED" && row.status !== "CANCELLED" ? (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => void updateStatus(row.id, "CLOSED")}
                        className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        {c.btnClose}
                      </button>
                    ) : (
                      <Link
                        href={{
                          pathname: "/company/vacancies/new",
                          query: { from: row.id },
                        }}
                        className="rounded-lg border border-[#e5ddd6] bg-white px-2.5 py-1 text-[11px] font-bold text-[#57504a] hover:bg-[#faf8f6]"
                      >
                        {c.btnCopy}
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
