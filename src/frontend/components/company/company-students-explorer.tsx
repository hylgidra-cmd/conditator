"use client";

import type { WorkType } from "@prisma/client";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { CompanySubscriptionPlans } from "@/frontend/components/company/company-subscription-plans";
import { postJson } from "@/backend/client/api";
import { Link, useRouter } from "@/i18n/navigation";
import styles from "./company-students-explorer.module.css";

export type CandidateEducationItem = {
  institution: string;
  degree: string | null;
  field: string | null;
  startYear: string | null;
  endYear: string | null;
};

export type CandidateExperienceItem = {
  organization: string;
  position: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
};

export type CandidateProjectItem = {
  name: string;
  link?: string | null;
  year?: string | null;
  description?: string | null;
};

export type CandidateExplorerItem = {
  id: string;
  fullName: string;
  shortName: string;
  initials: string;
  photo: string | null;
  roleTitle: string;
  about: string;
  location: string | null;
  regionKey: string;
  workTypes: WorkType[];
  skills: string[];
  languages: Array<{ name: string; level: string | null }>;
  education: CandidateEducationItem[];
  experience: CandidateExperienceItem[];
  projects: CandidateProjectItem[];
  contact: {
    email: string | null;
    phone: string | null;
    telegram: string | null;
    github: string | null;
  };
  personalityLabel: string | null;
  aiScore: number;
  skillMatchCount: number | null;
  isMukammal: boolean;
  isLocked: boolean;
  directionKeys: DirectionKey[];
  savedAtMs: number;
};

export type DirectionKey =
  | "dev"
  | "design"
  | "product"
  | "data"
  | "marketing"
  | "finance";

export type CompanyVacancyOption = {
  id: string;
  title: string;
};

type Props = {
  candidates: CandidateExplorerItem[];
  initialLikedIds: string[];
  hasActiveSubscription: boolean;
  companyVacancies: CompanyVacancyOption[];
  initialQuery?: string;
  initialRegion?: string;
};

const DIRECTION_ORDER: DirectionKey[] = [
  "dev",
  "design",
  "product",
  "data",
  "marketing",
  "finance",
];

const WORK_TYPE_ORDER: WorkType[] = [
  "FULL_TIME",
  "PART_TIME",
  "REMOTE",
  "INTERNSHIP",
];

const DEFAULT_REGIONS = [
  "Toshkent",
  "Samarqand",
  "Buxoro",
  "Andijon",
  "Nukus",
  "Farg'ona",
  "Namangan",
  "Xorazm",
  "Qashqadaryo",
  "Navoiy",
];

function prettySkillLabel(skill: string): string {
  const s = skill.trim();
  if (!s) return "";
  const lower = s.toLowerCase();
  const known: Record<string, string> = {
    javascript: "JavaScript",
    typescript: "TypeScript",
    react: "React",
    "next.js": "Next.js",
    "node.js": "Node.js",
    html5: "HTML5",
    html: "HTML",
    css3: "CSS3",
    css: "CSS",
    postgresql: "PostgreSQL",
    sql: "SQL",
    python: "Python",
    figma: "Figma",
    "ui/ux": "UI/UX",
    git: "Git",
    smm: "SMM",
    jira: "Jira",
    agile: "Agile",
    "power bi": "Power BI",
    tableau: "Tableau",
    excel: "Excel",
  };
  if (known[lower]) return known[lower];
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function matchProjectSkills(
  text: string,
  candidateSkills: string[],
): string[] {
  const hay = text.toLowerCase();
  const matched = candidateSkills.filter((sk) =>
    hay.includes(sk.toLowerCase()),
  );
  if (matched.length > 0) return matched.slice(0, 4);
  return candidateSkills.slice(0, 2);
}

export function CompanyStudentsExplorer({
  candidates,
  initialLikedIds,
  hasActiveSubscription,
  companyVacancies,
  initialQuery = "",
  initialRegion = "",
}: Props) {
  const t = useTranslations("CompanyTalentExplorer");
  const locale = useLocale();
  const langKey =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const skillFilterCopy = {
    kk: {
      title: "Keminde N kónlikpe sáykes",
      all: "Barlıǵı",
      atLeast: (n: number) => `Keminde ${n} / 6`,
      badge: (n: number) => `Kónlikpeler: ${n} / 6`,
    },
    uz: {
      title: "Kamida N ta ko'nikma mos",
      all: "Barchasi",
      atLeast: (n: number) => `Kamida ${n} / 6`,
      badge: (n: number) => `Ko'nikmalar: ${n} / 6`,
    },
    ru: {
      title: "Минимум N совпадений навыков",
      all: "Все",
      atLeast: (n: number) => `Минимум ${n} / 6`,
      badge: (n: number) => `Навыки: ${n} / 6`,
    },
    en: {
      title: "At least N skills matched",
      all: "All",
      atLeast: (n: number) => `At least ${n} / 6`,
      badge: (n: number) => `Skills: ${n} / 6`,
    },
  }[langKey];
  const router = useRouter();

  // Search & Filter States
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [listSearchOpen, setListSearchOpen] = useState(false);
  const [listQuery, setListQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);

  const [selectedDirections, setSelectedDirections] = useState<DirectionKey[]>(
    [],
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [skillPickerOpen, setSkillPickerOpen] = useState(false);
  const [skillFilterText, setSkillFilterText] = useState("");
  const skillBoxRef = useRef<HTMLDivElement | null>(null);

  const [selectedRegions, setSelectedRegions] = useState<string[]>(
    initialRegion ? [initialRegion] : [],
  );
  const [selectedWorkTypes, setSelectedWorkTypes] = useState<WorkType[]>([]);
  const [minSkillMatch, setMinSkillMatch] = useState<number>(0);

  // Accordion open states
  const [openDirectionSec, setOpenDirectionSec] = useState(true);
  const [openSkillsSec, setOpenSkillsSec] = useState(true);
  const [openRegionSec, setOpenRegionSec] = useState(true);
  const [openWorkTypeSec, setOpenWorkTypeSec] = useState(true);
  const [showAllRegions, setShowAllRegions] = useState(false);

  // Bookmark & Selection states
  const [likedSet, setLikedSet] = useState<Set<string>>(
    () => new Set(initialLikedIds),
  );
  const [busyLikeId, setBusyLikeId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    candidates[0]?.id ?? null,
  );

  // Modals: Direct Message & Unlock Plan
  const [messageTarget, setMessageTarget] =
    useState<CandidateExplorerItem | null>(null);
  const [selectedVacancyId, setSelectedVacancyId] = useState<string>(
    companyVacancies[0]?.id ?? "",
  );
  const [messageText, setMessageText] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [unlockModalCvId, setUnlockModalCvId] = useState<string | null>(null);

  // Close skill dropdown on outside click & modals on Escape
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (
        skillBoxRef.current &&
        !skillBoxRef.current.contains(e.target as Node)
      ) {
        setSkillPickerOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSkillPickerOpen(false);
        setMessageTarget(null);
        setUnlockModalCvId(null);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Available skills aggregated from real CVs (+ common fallback suggestions)
  const allSkillOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of candidates) {
      for (const sk of c.skills) {
        const clean = sk.trim().toLowerCase();
        if (clean) counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    for (const preset of [
      "react",
      "typescript",
      "javascript",
      "python",
      "sql",
      "figma",
      "node.js",
      "git",
      "excel",
    ]) {
      if (!counts.has(preset)) counts.set(preset, 0);
    }
    return Array.from(counts.entries())
      .sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        return a[0].localeCompare(b[0]);
      })
      .map(([key, count]) => ({
        key,
        label: prettySkillLabel(key),
        count,
      }));
  }, [candidates]);

  const filteredSkillOptions = useMemo(() => {
    const q = skillFilterText.trim().toLowerCase();
    return allSkillOptions.filter(
      (opt) =>
        !selectedSkills.includes(opt.key) &&
        (!q || opt.key.includes(q) || opt.label.toLowerCase().includes(q)),
    );
  }, [allSkillOptions, selectedSkills, skillFilterText]);

  // Regions sorted by real candidate presence
  const regionOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of DEFAULT_REGIONS) counts.set(r, 0);
    for (const c of candidates) {
      if (c.regionKey) {
        counts.set(c.regionKey, (counts.get(c.regionKey) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return DEFAULT_REGIONS.indexOf(a[0]) - DEFAULT_REGIONS.indexOf(b[0]);
    });
  }, [candidates]);

  const visibleRegions = showAllRegions
    ? regionOptions
    : regionOptions.slice(0, 4);

  // Filtered Candidates
  const filteredCandidates = useMemo(() => {
    const qNorm = appliedQuery.trim().toLowerCase();
    const listNorm = listQuery.trim().toLowerCase();

    return candidates.filter((c) => {
      if (savedOnly && !likedSet.has(c.id)) return false;

      if (qNorm) {
        const hay = [
          c.fullName,
          c.shortName,
          c.roleTitle,
          c.about,
          c.location ?? "",
          ...c.skills,
          ...c.education.map((e) => `${e.institution} ${e.field ?? ""}`),
          ...c.projects.map((p) => `${p.name} ${p.description ?? ""}`),
          ...c.experience.map(
            (ex) => `${ex.organization} ${ex.position ?? ""}`,
          ),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }

      if (listNorm) {
        const subHay =
          `${c.fullName} ${c.shortName} ${c.roleTitle} ${c.skills.join(" ")}`.toLowerCase();
        if (!subHay.includes(listNorm)) return false;
      }

      if (selectedDirections.length > 0) {
        const hasDir = selectedDirections.some((d) =>
          c.directionKeys.includes(d),
        );
        if (!hasDir) return false;
      }

      if (selectedSkills.length > 0) {
        const candSkillsLower = c.skills.map((s) => s.toLowerCase());
        const matchesSkill = selectedSkills.some((sel) =>
          candSkillsLower.some((cs) => cs.includes(sel) || sel.includes(cs)),
        );
        if (!matchesSkill) return false;
      }

      if (selectedRegions.length > 0) {
        const locLower = (c.location ?? "").toLowerCase();
        const matchesReg = selectedRegions.some(
          (reg) =>
            c.regionKey.toLowerCase() === reg.toLowerCase() ||
            locLower.includes(reg.toLowerCase()),
        );
        if (!matchesReg) return false;
      }

      if (selectedWorkTypes.length > 0) {
        const matchesWt = selectedWorkTypes.some((wt) =>
          c.workTypes.includes(wt),
        );
        if (!matchesWt) return false;
      }

      if (minSkillMatch > 0) {
        if ((c.skillMatchCount ?? 0) < minSkillMatch) return false;
      }

      return true;
    });
  }, [
    candidates,
    savedOnly,
    likedSet,
    appliedQuery,
    listQuery,
    selectedDirections,
    selectedSkills,
    selectedRegions,
    selectedWorkTypes,
    minSkillMatch,
  ]);

  const activeCandidate = useMemo(() => {
    if (filteredCandidates.length === 0) return null;
    return (
      filteredCandidates.find((c) => c.id === selectedId) ??
      filteredCandidates[0]
    );
  }, [filteredCandidates, selectedId]);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    setAppliedQuery(searchInput);
  }

  function clearAllFilters() {
    setSearchInput("");
    setAppliedQuery("");
    setListQuery("");
    setSavedOnly(false);
    setSelectedDirections([]);
    setSelectedSkills([]);
    setSelectedRegions([]);
    setSelectedWorkTypes([]);
    setMinSkillMatch(0);
  }

  function toggleDirection(dir: DirectionKey) {
    setSelectedDirections((prev) =>
      prev.includes(dir) ? prev.filter((d) => d !== dir) : [...prev, dir],
    );
  }

  function toggleRegion(reg: string) {
    setSelectedRegions((prev) =>
      prev.includes(reg) ? prev.filter((r) => r !== reg) : [...prev, reg],
    );
  }

  function toggleWorkType(wt: WorkType) {
    setSelectedWorkTypes((prev) =>
      prev.includes(wt) ? prev.filter((x) => x !== wt) : [...prev, wt],
    );
  }

  function addSkillFilter(skillKey: string) {
    const clean = skillKey.trim().toLowerCase();
    if (!clean) return;
    if (!selectedSkills.includes(clean)) {
      setSelectedSkills((prev) => [...prev, clean]);
    }
    setSkillFilterText("");
  }

  function removeSkillFilter(skillKey: string) {
    setSelectedSkills((prev) => prev.filter((s) => s !== skillKey));
  }

  async function handleToggleBookmark(cvId: string) {
    if (busyLikeId) return;
    const wasLiked = likedSet.has(cvId);
    setBusyLikeId(cvId);
    setLikedSet((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(cvId);
      else next.add(cvId);
      return next;
    });

    const res = await postJson<{ liked: boolean }>(
      `/api/candidates/${encodeURIComponent(cvId)}/like`,
      {},
    );
    setBusyLikeId(null);

    if (!res.ok) {
      setLikedSet((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.add(cvId);
        else next.delete(cvId);
        return next;
      });
    }
  }

  function handleOpenMessage(candidate: CandidateExplorerItem) {
    if (!hasActiveSubscription || candidate.isLocked) {
      setUnlockModalCvId(candidate.id);
      return;
    }
    setMessageError(null);
    setMessageText("");
    setMessageTarget(candidate);
  }

  async function submitDirectMessage(openOnly: boolean) {
    if (!messageTarget || sendingMessage) return;
    setSendingMessage(true);
    setMessageError(null);

    const res = await postJson<{ ok: boolean; conversationId: string }>(
      `/api/company/students/${encodeURIComponent(messageTarget.id)}/message`,
      {
        vacancyId: selectedVacancyId || undefined,
        text: openOnly ? undefined : messageText.trim() || undefined,
      },
    );
    setSendingMessage(false);

    if (!res.ok) {
      if (res.error === "SUBSCRIPTION_REQUIRED") {
        const targetId = messageTarget.id;
        setMessageTarget(null);
        setUnlockModalCvId(targetId);
        return;
      }
      setMessageError(t("messageModal.errorDefault"));
      return;
    }

    setMessageTarget(null);
    router.push(`/chat?id=${encodeURIComponent(res.data.conversationId)}`);
  }

  const hasAnyFilter =
    Boolean(appliedQuery.trim()) ||
    Boolean(listQuery.trim()) ||
    savedOnly ||
    selectedDirections.length > 0 ||
    selectedSkills.length > 0 ||
    selectedRegions.length > 0 ||
    selectedWorkTypes.length > 0 ||
    minSkillMatch > 0;

  return (
    <div className={`${styles.stage} font-ui`}>
      <div className="mx-auto max-w-[1400px] px-4 pt-5 pb-16 sm:px-6 lg:px-10 lg:pt-6">
        {/* ================= HERO BANNER (3D CV STACK + MAGNIFYING LOUPE) ================= */}
        <section className={styles.heroWrap}>
          <div aria-hidden className={styles.heroArtwork} />
          <div aria-hidden className={styles.heroScrim} />

          <div className="relative z-10 flex min-h-[178px] flex-col justify-center px-6 py-7 sm:min-h-[206px] sm:px-10 lg:min-h-[224px] lg:px-12">
            <div className="max-w-xl">
              <h1 className="text-[28px] leading-[1.14] font-extrabold tracking-tight text-[#161210] sm:text-[36px] lg:text-[40px] dark:text-[#fbf7f4]">
                {t("heroTitle")}
              </h1>
              <p className="mt-2 text-sm font-medium text-[#5b5653] sm:text-base dark:text-[#c3afa0]">
                {t("heroSubtitle")}
              </p>

              {!hasActiveSubscription ? (
                <div className="mt-3.5">
                  <button
                    type="button"
                    onClick={() =>
                      setUnlockModalCvId(activeCandidate?.id ?? "plan")
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d8530e]/28 bg-white/85 px-3.5 py-1.5 text-xs font-extrabold text-[#d94f0d] shadow-sm transition hover:bg-white dark:border-[#f28237]/38 dark:bg-[#1b1512]/90 dark:text-[#f2853b]"
                  >
                    <svg
                      aria-hidden
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                    </svg>
                    <span>{t("unlockSubscriptionBtn")}</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* ================= FULL-WIDTH SEARCH BAR ================= */}
        <section className={`${styles.searchDock} mt-4 p-2.5 sm:p-3`}>
          <form
            onSubmit={handleSearchSubmit}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto]"
          >
            <div className="relative flex items-center">
              <svg
                aria-hidden
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pointer-events-none absolute left-3.5 text-[#6f6a66] dark:text-[#a7a19c]"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setAppliedQuery(e.target.value);
                }}
                placeholder={t("searchPlaceholder")}
                className="h-11 w-full rounded-xl border border-[#e8ddd5] bg-[#f8fcfa] pr-4 pl-10 text-sm font-medium outline-none transition focus:border-[#d8530e] focus:bg-white dark:border-[#d84f0e] dark:bg-[#16110f] dark:text-white dark:placeholder:text-[#97918c] dark:focus:border-[#f28237]"
              />
            </div>

            <button
              type="submit"
              className={`${styles.ctaBtn} h-11 cursor-pointer px-8 text-sm`}
            >
              {t("searchBtn")}
            </button>
          </form>
        </section>

        {/* ================= 3-COLUMN MASTER-DETAIL WORKSPACE ================= */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,360px)_minmax(0,1fr)] lg:items-start">
          {/* ---------- COLUMN 1: LEFT FILTERS ---------- */}
          <aside className={`${styles.panel} p-4 sm:p-5`}>
            <div className="flex items-center justify-between border-b border-[#f0eae5] pb-3.5 dark:border-[#37271f]">
              <div className="flex items-center gap-2">
                <svg
                  aria-hidden
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-[#d8520e] dark:text-[#f28237]"
                >
                  <line x1="4" x2="20" y1="6" y2="6" />
                  <line x1="7" x2="17" y1="12" y2="12" />
                  <line x1="10" x2="14" y1="18" y2="18" />
                </svg>
                <h2 className="text-[15px] font-extrabold text-[#191513] dark:text-[#f9f4f0]">
                  {t("filtersTitle")}
                </h2>
              </div>

              <button
                type="button"
                onClick={clearAllFilters}
                disabled={!hasAnyFilter}
                className="cursor-pointer text-xs font-bold text-[#d8520e] transition hover:underline disabled:cursor-default disabled:opacity-45 dark:text-[#f28237]"
              >
                {t("clearBtn")}
              </button>
            </div>

            {/* 1. Yo'nalish (Direction) */}
            <div className="border-b border-[#f0eae5] py-4 dark:border-[#37271f]">
              <button
                type="button"
                onClick={() => setOpenDirectionSec((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between text-left"
              >
                <span className="text-[13px] font-extrabold text-[#1f1a18] dark:text-[#f6ede7]">
                  {t("directionTitle")}
                </span>
                <span className="text-xs text-[#77726f] dark:text-[#a29b96]">
                  {openDirectionSec ? "▴" : "▾"}
                </span>
              </button>

              {openDirectionSec ? (
                <div className="mt-3 space-y-2.5">
                  {DIRECTION_ORDER.map((dir) => {
                    const checked = selectedDirections.includes(dir);
                    return (
                      <label
                        key={dir}
                        className="flex cursor-pointer items-center gap-2.5 text-[13px]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDirection(dir)}
                          className="size-4 cursor-pointer rounded border-[#d6c6ba] accent-[#d8520e] dark:border-[#d8520e] dark:accent-[#f17a2b]"
                        />
                        <span className="font-medium text-[#342b26] dark:text-[#ebdfd6]">
                          {t(`directions.${dir}`)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* 2. Ko'nikmalar (Multi-Skill Tag Picker) */}
            <div
              ref={skillBoxRef}
              className="relative border-b border-[#f0eae5] py-4 dark:border-[#37271f]"
            >
              <button
                type="button"
                onClick={() => setOpenSkillsSec((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between text-left"
              >
                <span className="text-[13px] font-extrabold text-[#1f1a18] dark:text-[#f6ede7]">
                  {t("skillsTitle")}
                </span>
                <span className="text-xs text-[#77726f] dark:text-[#a29b96]">
                  {openSkillsSec ? "▴" : "▾"}
                </span>
              </button>

              {openSkillsSec ? (
                <div className="mt-3">
                  <div
                    onClick={() => setSkillPickerOpen(true)}
                    className="flex min-h-10 cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-[#e4d8cf] bg-[#f8fcfa] px-2.5 py-1.5 pr-7 relative dark:border-[#d8500e] dark:bg-[#15100e]"
                  >
                    {selectedSkills.map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#d8530e]/20 bg-[#f5e9e0] px-2 py-0.5 text-[11px] font-bold text-[#d94f0c] dark:border-[#f28237]/30 dark:bg-[#36241c] dark:text-[#f39049]"
                      >
                        <span>{prettySkillLabel(sk)}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSkillFilter(sk);
                          }}
                          className="cursor-pointer text-xs leading-none opacity-75 hover:opacity-100"
                        >
                          ×
                        </button>
                      </span>
                    ))}

                    <input
                      type="text"
                      value={skillFilterText}
                      onFocus={() => setSkillPickerOpen(true)}
                      onChange={(e) => {
                        setSkillFilterText(e.target.value);
                        setSkillPickerOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && skillFilterText.trim()) {
                          e.preventDefault();
                          addSkillFilter(skillFilterText);
                        }
                      }}
                      placeholder={
                        selectedSkills.length === 0
                          ? t("skillsPlaceholder")
                          : ""
                      }
                      className="min-w-[68px] flex-1 bg-transparent text-xs font-medium outline-none dark:text-white dark:placeholder:text-[#938d88]"
                    />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSkillPickerOpen((v) => !v);
                      }}
                      aria-label={t("skillsTitle")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-xs text-[#736e6b] dark:text-[#a29b96]"
                    >
                      ▾
                    </button>
                  </div>

                  {skillPickerOpen ? (
                    <div className="mt-1.5 max-h-44 overflow-y-auto rounded-xl border border-[#e4d8cf] bg-white p-1.5 shadow-lg dark:border-[#d8510e] dark:bg-[#181210]">
                      {filteredSkillOptions.length === 0 ? (
                        <p className="px-2.5 py-2 text-xs text-[#77726f] dark:text-[#a29b96]">
                          {t("skillsEmpty")}
                        </p>
                      ) : (
                        filteredSkillOptions.slice(0, 12).map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              addSkillFilter(opt.key);
                              setSkillPickerOpen(false);
                            }}
                            className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-[#2a211d] transition hover:bg-[#f7f0eb] dark:text-[#f4e7de] dark:hover:bg-[#2c1e18]"
                          >
                            <span>{opt.label}</span>
                            {opt.count > 0 ? (
                              <span className="text-[11px] text-[#7f7b78] dark:text-[#98928d]">
                                {opt.count}
                              </span>
                            ) : null}
                          </button>
                        ))
                      )}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* 3. Hudud (Region) */}
            <div className="border-b border-[#f0eae5] py-4 dark:border-[#37271f]">
              <button
                type="button"
                onClick={() => setOpenRegionSec((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between text-left"
              >
                <span className="text-[13px] font-extrabold text-[#1f1a18] dark:text-[#f6ede7]">
                  {t("regionTitle")}
                </span>
                <span className="text-xs text-[#77726f] dark:text-[#a29b96]">
                  {openRegionSec ? "▴" : "▾"}
                </span>
              </button>

              {openRegionSec ? (
                <div className="mt-3 space-y-2.5">
                  {visibleRegions.map(([reg, count]) => {
                    const checked = selectedRegions.includes(reg);
                    return (
                      <label
                        key={reg}
                        className="flex cursor-pointer items-center justify-between gap-2 text-[13px]"
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRegion(reg)}
                            className="size-4 cursor-pointer rounded border-[#d6c6ba] accent-[#d8520e] dark:border-[#d8520e] dark:accent-[#f17a2b]"
                          />
                          <span className="font-medium text-[#342b26] dark:text-[#ebdfd6]">
                            {reg}
                          </span>
                        </span>
                        {count > 0 ? (
                          <span className="text-xs font-semibold text-[#807c79] dark:text-[#99938e]">
                            ({count})
                          </span>
                        ) : null}
                      </label>
                    );
                  })}

                  {regionOptions.length > 4 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllRegions((v) => !v)}
                      className="mt-1 inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#d8520e] hover:underline dark:text-[#f28237]"
                    >
                      <span>
                        {showAllRegions ? t("showLess") : t("showMore")}
                      </span>
                      <span>{showAllRegions ? "▴" : "▾"}</span>
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* 4. Ish turi (Work Type) */}
            <div className="pt-4">
              <button
                type="button"
                onClick={() => setOpenWorkTypeSec((v) => !v)}
                className="flex w-full cursor-pointer items-center justify-between text-left"
              >
                <span className="text-[13px] font-extrabold text-[#1f1a18] dark:text-[#f6ede7]">
                  {t("workTypeTitle")}
                </span>
                <span className="text-xs text-[#77726f] dark:text-[#a29b96]">
                  {openWorkTypeSec ? "▴" : "▾"}
                </span>
              </button>

              {openWorkTypeSec ? (
                <div className="mt-3 space-y-2.5">
                  {WORK_TYPE_ORDER.map((wt) => {
                    const checked = selectedWorkTypes.includes(wt);
                    return (
                      <label
                        key={wt}
                        className="flex cursor-pointer items-center gap-2.5 text-[13px]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleWorkType(wt)}
                          className="size-4 cursor-pointer rounded border-[#d6c6ba] accent-[#d8520e] dark:border-[#d8520e] dark:accent-[#f17a2b]"
                        />
                        <span className="font-medium text-[#342b26] dark:text-[#ebdfd6]">
                          {t(`workTypes.${wt}`)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* 5. TZ 3: Kamida N ta kasb ko'nikmasi mos (0..6) */}
            <div className="mt-4 border-t border-[#f0eae5] pt-4 dark:border-[#37271f]">
              <label
                htmlFor="min-skill-match"
                className="block text-[13px] font-extrabold text-[#1f1a18] dark:text-[#f6ede7]"
              >
                {skillFilterCopy.title}
              </label>
              <select
                id="min-skill-match"
                value={minSkillMatch}
                onChange={(e) => setMinSkillMatch(Number(e.target.value))}
                className="mt-2 h-9 w-full cursor-pointer rounded-xl border border-[#e4d8cf] bg-[#f8fcfa] px-2.5 text-xs font-bold outline-none focus:border-[#d8530e] dark:border-[#d8500e] dark:bg-[#15100e] dark:text-white"
              >
                <option value={0}>{skillFilterCopy.all}</option>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {skillFilterCopy.atLeast(n)}
                  </option>
                ))}
              </select>
            </div>
          </aside>

          {/* ---------- COLUMN 2: CANDIDATES LIST ---------- */}
          <section className={`${styles.panel} p-4 sm:p-5`}>
            <div className="flex items-center justify-between gap-2 pb-3.5">
              <h2 className="text-[15px] font-extrabold text-[#191513] dark:text-[#f9f4f0]">
                {t("selectedStudentsTitle", {
                  count: filteredCandidates.length,
                })}
              </h2>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSavedOnly((v) => !v)}
                  aria-label={t("savedOnlyAria")}
                  title={t("savedOnlyAria")}
                  className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border transition ${
                    savedOnly
                      ? "border-[#d8530e] bg-[#f6ebe3] text-[#d94f0c] dark:border-[#f28237] dark:bg-[#35241b] dark:text-[#f28237]"
                      : "border-transparent text-[#6f6a66] hover:bg-[#f6f1ee] dark:text-[#a59f9b] dark:hover:bg-[#1e1815]"
                  }`}
                >
                  <svg
                    aria-hidden
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill={savedOnly ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => setListSearchOpen((v) => !v)}
                  aria-label={t("searchBtn")}
                  className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border transition ${
                    listSearchOpen || listQuery
                      ? "border-[#d8530e]/35 bg-[#f6ede7] text-[#d94f0c] dark:border-[#f28237]/40 dark:bg-[#2d1f17] dark:text-[#f28237]"
                      : "border-transparent text-[#6f6a66] hover:bg-[#f6f1ee] dark:text-[#a59f9b] dark:hover:bg-[#1e1815]"
                  }`}
                >
                  <svg
                    aria-hidden
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </button>
              </div>
            </div>

            {listSearchOpen ? (
              <div className="mb-3">
                <input
                  type="text"
                  value={listQuery}
                  onChange={(e) => setListQuery(e.target.value)}
                  placeholder={t("listSearchPlaceholder")}
                  className="h-9 w-full rounded-xl border border-[#e4d8cf] bg-[#f8fcfa] px-3 text-xs font-medium outline-none focus:border-[#d8530e] dark:border-[#d8500e] dark:bg-[#15100e] dark:text-white dark:placeholder:text-[#938d88] dark:focus:border-[#f28237]"
                />
              </div>
            ) : null}

            {filteredCandidates.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#e4d7ce] px-4 py-10 text-center dark:border-[#d84f0e]">
                <p className="text-sm font-bold text-[#281f1a] dark:text-[#f6ede7]">
                  {t("emptyListTitle")}
                </p>
                <p className="mt-1 text-xs text-[#746f6b] dark:text-[#a29c98]">
                  {t("emptyListHint")}
                </p>
              </div>
            ) : (
              <div className="max-h-[680px] space-y-2.5 overflow-y-auto pr-0.5">
                {filteredCandidates.map((cand) => {
                  const isActive = activeCandidate?.id === cand.id;
                  const topSkills = cand.skills.slice(0, 2);

                  return (
                    <div
                      key={cand.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedId(cand.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedId(cand.id);
                        }
                      }}
                      className={`${styles.candidateCard} ${
                        isActive ? styles.candidateCardActive : ""
                      } flex cursor-pointer items-center justify-between gap-3 p-3.5 outline-none`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {cand.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={cand.photo}
                            alt={cand.shortName}
                            className="size-11 shrink-0 rounded-xl object-cover ring-1 ring-[#d8530e]/20 dark:ring-[#f28237]/30"
                          />
                        ) : (
                          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#f1e1d5] text-sm font-extrabold tracking-tight text-[#da4e0c] dark:bg-[#35241b] dark:text-[#f2853b]">
                            {cand.initials}
                          </div>
                        )}

                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-extrabold text-[#181412] dark:text-[#faf6f3]">
                            {cand.shortName}
                          </h3>
                          <p className="truncate text-xs font-medium text-[#5e5956] dark:text-[#b2aca7]">
                            {cand.roleTitle}
                          </p>
                          {cand.about ? (
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-[#746d68] dark:text-[#a89f99]">
                              {cand.about}
                            </p>
                          ) : null}
                          <div className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#706b67] dark:text-[#a09a96]">
                            <svg
                              aria-hidden
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="shrink-0 text-[#d8520e] dark:text-[#f28237]"
                            >
                              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                              <circle cx="12" cy="10" r="3" />
                            </svg>
                            <span className="truncate">
                              {cand.location || t("hiddenLocation")}
                            </span>
                          </div>
                        </div>
                      </div>

                      {topSkills.length > 0 ? (
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          {cand.skillMatchCount !== null &&
                          cand.skillMatchCount > 0 ? (
                            <span className="rounded-full bg-[#f6ece4] px-2 py-0.5 text-[10px] font-extrabold text-[#da4e0c] dark:bg-[#35241b] dark:text-[#f2853b]">
                              {skillFilterCopy.badge(cand.skillMatchCount)}
                            </span>
                          ) : null}
                          {topSkills.map((sk) => (
                            <span key={sk} className={styles.skillChip}>
                              {prettySkillLabel(sk)}
                            </span>
                          ))}
                        </div>
                      ) : cand.skillMatchCount !== null &&
                        cand.skillMatchCount > 0 ? (
                        <span className="shrink-0 rounded-full bg-[#f6ece4] px-2 py-0.5 text-[10px] font-extrabold text-[#da4e0c] dark:bg-[#35241b] dark:text-[#f2853b]">
                          {skillFilterCopy.badge(cand.skillMatchCount)}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* ---------- COLUMN 3: CV PREVIEW (FOLDED DOG-EAR DOCUMENT) ---------- */}
          <section className={`${styles.panel} p-4 sm:p-5 lg:sticky lg:top-22`}>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <h2 className="text-[16px] font-extrabold text-[#191513] dark:text-[#f9f4f0]">
                {t("cvPreviewTitle")}
              </h2>

              {activeCandidate ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(activeCandidate.id)}
                    disabled={busyLikeId === activeCandidate.id}
                    aria-label={t("bookmarkAria")}
                    title={t("bookmarkAria")}
                    className={`inline-flex size-9.5 cursor-pointer items-center justify-center rounded-xl border transition ${
                      likedSet.has(activeCandidate.id)
                        ? "border-[#d8530e] bg-[#f6ebe3] text-[#d94f0c] dark:border-[#f28237] dark:bg-[#38261d] dark:text-[#f28237]"
                        : "border-[#e4d7ce] bg-white text-[#4a4541] hover:border-[#d8530e] dark:border-[#d8500e] dark:bg-[#17120f] dark:text-[#ddc7b8] dark:hover:border-[#f28237]"
                    }`}
                  >
                    <svg
                      aria-hidden
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill={
                        likedSet.has(activeCandidate.id)
                          ? "currentColor"
                          : "none"
                      }
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenMessage(activeCandidate)}
                    className={`${styles.ctaBtn} h-9.5 cursor-pointer px-4 text-xs sm:text-[13px]`}
                  >
                    <svg
                      aria-hidden
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
                    </svg>
                    <span>{t("messageBtn")}</span>
                  </button>
                </div>
              ) : null}
            </div>

            {!activeCandidate ? (
              <div className="rounded-2xl border border-dashed border-[#e4d7ce] px-5 py-14 text-center dark:border-[#d84f0e]">
                <p className="text-sm font-bold text-[#281f1a] dark:text-[#f6ede7]">
                  {t("emptyListTitle")}
                </p>
                <p className="mt-1 text-xs text-[#746f6b] dark:text-[#a29c98]">
                  {t("emptyListHint")}
                </p>
              </div>
            ) : (
              <div className={styles.cvSheetOuter}>
                {/* Authentic Folded Paper Dog-Ear Flap SVG */}
                <svg
                  aria-hidden
                  viewBox="0 0 38 38"
                  className={styles.cvDogEar}
                >
                  <defs>
                    <linearGradient
                      id="dogEarLight"
                      x1="0%"
                      y1="100%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#ebded5" />
                      <stop offset="100%" stopColor="#f8f3ef" />
                    </linearGradient>
                    <linearGradient
                      id="dogEarDark"
                      x1="0%"
                      y1="100%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#d8500e" />
                      <stop offset="100%" stopColor="#2b1d16" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M1 1 L1 26 Q1 36 11 36 L37 36 Z"
                    className="fill-[url(#dogEarLight)] stroke-[#dac7b9] dark:fill-[url(#dogEarDark)] dark:stroke-[#f28237]/55"
                    strokeWidth="1.2"
                  />
                </svg>

                <article className={`${styles.cvSheet} p-5 sm:p-6`}>
                  {/* Candidate Header */}
                  <div className="flex flex-wrap items-start gap-4 border-b border-[#f0eae6] pb-5 pr-6 dark:border-[#3d2b22]">
                    {activeCandidate.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activeCandidate.photo}
                        alt={activeCandidate.fullName}
                        className="size-15 shrink-0 rounded-2xl object-cover ring-1 ring-[#d8530e]/25 dark:ring-[#f28237]/35"
                      />
                    ) : (
                      <div className="flex size-15 shrink-0 items-center justify-center rounded-2xl bg-[#f2e3d8] text-lg font-extrabold tracking-tight text-[#da4e0c] dark:bg-[#38261d] dark:text-[#f2853b]">
                        {activeCandidate.initials}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-extrabold tracking-tight text-[#161210] dark:text-[#fbf7f4]">
                          {activeCandidate.fullName}
                        </h3>
                        <span className="inline-flex items-center rounded-full border border-[#d8530e]/20 bg-[#f8f1ec] px-2.5 py-0.5 text-[11px] font-extrabold text-[#d8500d] dark:border-[#f28237]/30 dark:bg-[#2c1e16] dark:text-[#f2853b]">
                          {t("aiQualityBadge", {
                            score: activeCandidate.aiScore,
                          })}
                        </span>
                      </div>

                      <p className="mt-0.5 text-sm font-semibold text-[#5c5754] dark:text-[#c3afa0]">
                        {activeCandidate.roleTitle}
                      </p>

                      {activeCandidate.skills.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {activeCandidate.skills.slice(0, 7).map((sk) => (
                            <span key={sk} className={styles.skillChip}>
                              {prettySkillLabel(sk)}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      {/* Contact details or Locked Subscription Notice */}
                      {activeCandidate.isLocked ? (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4d8cf] bg-[#fbf7f4] px-3 py-2 text-xs dark:border-[#d84f0e] dark:bg-[#181210]">
                          <span className="text-[#534e4a] dark:text-[#c1ac9d]">
                            {t("lockedTeaserNotice")}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setUnlockModalCvId(activeCandidate.id)
                            }
                            className="cursor-pointer font-extrabold text-[#d8520e] hover:underline dark:text-[#f28237]"
                          >
                            {t("unlockSubscriptionBtn")} →
                          </button>
                        </div>
                      ) : activeCandidate.contact.phone ||
                        activeCandidate.contact.email ||
                        activeCandidate.contact.telegram ? (
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#5c5753] dark:text-[#b2aca7]">
                          {activeCandidate.contact.phone ? (
                            <span>{activeCandidate.contact.phone}</span>
                          ) : null}
                          {activeCandidate.contact.email ? (
                            <span>{activeCandidate.contact.email}</span>
                          ) : null}
                          {activeCandidate.contact.telegram ? (
                            <span>{activeCandidate.contact.telegram}</span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* PERSON SUMMARY SECTION (always shown at top of CV preview) */}
                  {activeCandidate.about ? (
                    <div className="border-b border-[#f0eae6] py-4 dark:border-[#3d2b22]">
                      <h4 className="text-[14px] font-extrabold text-[#191513] dark:text-[#f9f4f0]">
                        {t("aboutTitle")}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4f4945] dark:text-[#d5c4b8]">
                        {activeCandidate.about}
                      </p>
                    </div>
                  ) : null}

                  {/* EDUCATION SECTION */}
                  <div className="border-b border-[#f0eae6] py-4 dark:border-[#3d2b22]">
                    <div className="flex items-center gap-2">
                      <svg
                        aria-hidden
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="text-[#d8520e] dark:text-[#f28237]"
                      >
                        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                        <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
                      </svg>
                      <h4 className="text-[15px] font-extrabold text-[#191513] dark:text-[#f9f4f0]">
                        {t("educationTitle")}
                      </h4>
                    </div>

                    {activeCandidate.education.length === 0 ? (
                      <p className="mt-2.5 text-xs text-[#77726f] dark:text-[#a29b96]">
                        {t("educationEmpty")}
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-3">
                        {activeCandidate.education.map((edu, idx) => {
                          const degreeLine = [edu.field, edu.degree]
                            .filter(Boolean)
                            .join(" — ");
                          const yearsLine =
                            edu.startYear || edu.endYear
                              ? `${edu.startYear ?? ""} – ${edu.endYear ?? t("presentLabel")}`
                              : null;

                          return (
                            <li
                              key={`${edu.institution}-${idx}`}
                              className="flex items-start gap-2.5"
                            >
                              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#d8530e] dark:bg-[#f28237]" />
                              <div className="min-w-0">
                                <p className="text-[13.5px] font-bold text-[#1d1816] dark:text-[#f9f3ef]">
                                  {edu.institution}
                                </p>
                                {degreeLine ? (
                                  <p className="text-xs font-medium text-[#635e5a] dark:text-[#c3afa0]">
                                    {degreeLine}
                                  </p>
                                ) : null}
                                {yearsLine ? (
                                  <p className="mt-0.5 text-xs text-[#7d7875] dark:text-[#9d9792]">
                                    {yearsLine}
                                  </p>
                                ) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* PROJECTS SECTION (shown when candidate has projects) */}
                  {activeCandidate.projects.length > 0 ? (
                    <div className="border-b border-[#f0eae6] py-4 dark:border-[#3d2b22]">
                      <div className="flex items-center gap-2">
                        <svg
                          aria-hidden
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="text-[#d8520e] dark:text-[#f28237]"
                        >
                          <polygon points="12 2 2 7 12 12 22 7 12 2" />
                          <polyline points="2 17 12 22 22 17" />
                          <polyline points="2 12 12 17 22 12" />
                        </svg>
                        <h4 className="text-[15px] font-extrabold text-[#191513] dark:text-[#f9f4f0]">
                          {t("projectsTitle")}
                        </h4>
                      </div>

                      <ul className="mt-3 space-y-3.5">
                        {activeCandidate.projects.map((proj, idx) => {
                          const pSkills = matchProjectSkills(
                            `${proj.name} ${proj.description ?? ""}`,
                            activeCandidate.skills,
                          );
                          return (
                            <li
                              key={`${proj.name}-${idx}`}
                              className="flex items-start gap-2.5"
                            >
                              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#1d1816] dark:bg-[#c3afa0]" />
                              <div className="min-w-0 flex-1">
                                <p className="text-[13.5px] font-bold text-[#1d1816] dark:text-[#f9f3ef]">
                                  {proj.name}
                                  {proj.year ? ` (${proj.year})` : ""}
                                </p>
                                {proj.description ? (
                                  <p className="mt-0.5 text-xs leading-relaxed text-[#635e5a] dark:text-[#c3afa0]">
                                    {proj.description}
                                  </p>
                                ) : null}
                                {pSkills.length > 0 ? (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {pSkills.map((sk) => (
                                      <span
                                        key={sk}
                                        className={styles.skillChip}
                                      >
                                        {prettySkillLabel(sk)}
                                      </span>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}

                  {/* EXPERIENCE SECTION (shown when candidate has work experience) */}
                  {activeCandidate.experience.length > 0 ? (
                    <div className="border-b border-[#f0eae6] py-4 dark:border-[#3d2b22]">
                      <div className="flex items-center gap-2">
                        <svg
                          aria-hidden
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="text-[#d8520e] dark:text-[#f28237]"
                        >
                          <rect
                            width="20"
                            height="14"
                            x="2"
                            y="7"
                            rx="2"
                            ry="2"
                          />
                          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                        </svg>
                        <h4 className="text-[15px] font-extrabold text-[#191513] dark:text-[#f9f4f0]">
                          {t("experienceTitle")}
                        </h4>
                      </div>

                      <ul className="mt-3 space-y-3.5">
                        {activeCandidate.experience.map((exp, idx) => {
                          const eSkills = matchProjectSkills(
                            `${exp.organization} ${exp.position ?? ""} ${exp.description ?? ""}`,
                            activeCandidate.skills,
                          );
                          const period =
                            exp.startDate || exp.endDate
                              ? `${exp.startDate ?? ""} – ${exp.endDate ?? t("presentLabel")}`
                              : null;

                          return (
                            <li
                              key={`${exp.organization}-${idx}`}
                              className="flex items-start gap-2.5"
                            >
                              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#1d1816] dark:bg-[#c3afa0]" />
                              <div className="min-w-0 flex-1">
                                <p className="text-[13.5px] font-bold text-[#1d1816] dark:text-[#f9f3ef]">
                                  {exp.position
                                    ? `${exp.position} · ${exp.organization}`
                                    : exp.organization}
                                </p>
                                {period ? (
                                  <p className="text-[11px] font-medium text-[#7d7875] dark:text-[#9d9792]">
                                    {period}
                                  </p>
                                ) : null}
                                {exp.description ? (
                                  <p className="mt-0.5 text-xs leading-relaxed text-[#635e5a] dark:text-[#c3afa0]">
                                    {exp.description}
                                  </p>
                                ) : null}
                                {eSkills.length > 0 ? (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {eSkills.map((sk) => (
                                      <span
                                        key={sk}
                                        className={styles.skillChip}
                                      >
                                        {prettySkillLabel(sk)}
                                      </span>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}

                  {/* LANGUAGES, PERSONALITY & FOOTER ACTIONS */}
                  <div className="pt-4">
                    {(activeCandidate.languages.length > 0 ||
                      activeCandidate.personalityLabel) && (
                      <div className="mb-4 flex flex-wrap gap-2">
                        {activeCandidate.languages.map((lang) => (
                          <span
                            key={lang.name}
                            className="inline-flex items-center rounded-lg border border-[#e9dfd7] bg-[#fbf8f5] px-2.5 py-1 text-[11px] font-semibold text-[#3e3936] dark:border-[#d84f0e] dark:bg-[#191411] dark:text-[#e9d6c9]"
                          >
                            {lang.level
                              ? `${prettySkillLabel(lang.name)} (${lang.level})`
                              : prettySkillLabel(lang.name)}
                          </span>
                        ))}

                        {activeCandidate.personalityLabel ? (
                          <span className="inline-flex items-center rounded-lg border border-[#d8530e]/25 bg-[#f8f1ec] px-2.5 py-1 text-[11px] font-bold text-[#d94f0c] dark:border-[#f28237]/30 dark:bg-[#2d1f17] dark:text-[#f39049]">
                            {activeCandidate.personalityLabel}
                          </span>
                        ) : null}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <Link
                        href={`/company/students/${activeCandidate.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#d8520e] hover:underline dark:text-[#f28237]"
                      >
                        <span>{t("openFullCv")}</span>
                        <span>→</span>
                      </Link>

                      {activeCandidate.isLocked ? (
                        <button
                          type="button"
                          onClick={() =>
                            setUnlockModalCvId(activeCandidate.id)
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4d8cf] bg-[#fbf7f4] px-3 py-1.5 text-xs font-bold text-[#d94f0c] transition hover:border-[#d8530e] dark:border-[#d8500e] dark:bg-[#1b1512] dark:text-[#f2853b]"
                        >
                          {t("unlockSubscriptionBtn")}
                        </button>
                      ) : (
                        <a
                          href={`/api/cv/${activeCandidate.id}/pdf`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4d8cf] bg-[#fbf7f4] px-3 py-1.5 text-xs font-bold text-[#d94f0c] transition hover:border-[#d8530e] dark:border-[#d8500e] dark:bg-[#1b1512] dark:text-[#f2853b]"
                        >
                          <svg
                            aria-hidden
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" x2="12" y1="15" y2="3" />
                          </svg>
                          <span>{t("downloadPdf")}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* ================= DIRECT MESSAGE MODAL ================= */}
      {messageTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setMessageTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#e4d8cf] bg-white p-6 shadow-2xl dark:border-[#d8520e] dark:bg-[#15100e]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#181412] dark:text-[#faf6f3]">
                  {t("messageModal.title")}
                </h3>
                <p className="mt-1 text-xs text-[#696461] dark:text-[#b2aca7]">
                  {t("messageModal.subtitle", {
                    name: messageTarget.fullName,
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMessageTarget(null)}
                className="cursor-pointer rounded-lg px-2 py-1 text-sm font-bold text-[#6f6a66] hover:bg-[#f6f1ee] dark:text-[#b2aca7] dark:hover:bg-[#211a17]"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              {companyVacancies.length > 0 ? (
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#2a211d] dark:text-[#f1e4db]">
                    {t("messageModal.vacancyLabel")}
                  </label>
                  <select
                    value={selectedVacancyId}
                    onChange={(e) => setSelectedVacancyId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#e4d8cf] bg-[#f8fcfa] px-3 text-xs font-semibold outline-none focus:border-[#d8530e] dark:border-[#d8500e] dark:bg-[#191411] dark:text-white"
                  >
                    <option value="">{t("messageModal.vacancyNone")}</option>
                    {companyVacancies.map((vac) => (
                      <option key={vac.id} value={vac.id}>
                        {vac.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#2a211d] dark:text-[#f1e4db]">
                  {t("messageModal.messageLabel")}
                </label>
                <textarea
                  rows={4}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={t("messageModal.messagePlaceholder")}
                  className="w-full rounded-xl border border-[#e4d8cf] bg-[#f8fcfa] p-3 text-xs leading-relaxed outline-none focus:border-[#d8530e] dark:border-[#d8500e] dark:bg-[#191411] dark:text-white dark:placeholder:text-[#938d88]"
                />
              </div>

              {messageError ? (
                <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300">
                  {messageError}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMessageTarget(null)}
                  className="h-9.5 cursor-pointer rounded-xl border border-[#e4d8cf] px-3.5 text-xs font-bold text-[#4a4541] hover:bg-[#faf5f2] dark:border-[#d8500e] dark:text-[#e3cfc1] dark:hover:bg-[#1f1815]"
                >
                  {t("messageModal.cancel")}
                </button>
                <button
                  type="button"
                  disabled={sendingMessage}
                  onClick={() => submitDirectMessage(true)}
                  className="h-9.5 cursor-pointer rounded-xl border border-[#d8530e]/35 bg-[#f6ede7] px-3.5 text-xs font-extrabold text-[#d94f0c] hover:bg-[#f1e4da] dark:border-[#f28237]/40 dark:bg-[#2e1f18] dark:text-[#f2853b]"
                >
                  {t("messageModal.openChatOnly")}
                </button>
                <button
                  type="button"
                  disabled={sendingMessage || !messageText.trim()}
                  onClick={() => submitDirectMessage(false)}
                  className={`${styles.ctaBtn} h-9.5 cursor-pointer px-4 text-xs disabled:opacity-55`}
                >
                  {sendingMessage
                    ? t("messageModal.sending")
                    : t("messageModal.sendAndOpen")}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ================= SUBSCRIPTION UNLOCK MODAL ================= */}
      {unlockModalCvId ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setUnlockModalCvId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#e4d8cf] bg-white p-6 shadow-2xl dark:border-[#d8520e] dark:bg-[#15100e]"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#181412] dark:text-[#faf6f3]">
                  {t("unlockModal.title")}
                </h3>
                <p className="mt-1 text-xs text-[#696461] dark:text-[#b2aca7]">
                  {t("unlockModal.subtitle")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUnlockModalCvId(null)}
                className="cursor-pointer rounded-lg px-2 py-1 text-sm font-bold text-[#6f6a66] hover:bg-[#f6f1ee] dark:text-[#b2aca7] dark:hover:bg-[#211a17]"
              >
                ✕
              </button>
            </div>

            <CompanySubscriptionPlans
              cvId={unlockModalCvId === "plan" ? undefined : unlockModalCvId}
              compact
              onSubmitted={() => setUnlockModalCvId(null)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
