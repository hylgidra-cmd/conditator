"use client";

import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type ProfessionArea = {
  id: string;
  name: string;
  professions: Array<{
    id: string;
    name: string;
    hasSkillTemplate: boolean;
  }>;
};

type TemplateSkill = {
  id: string;
  position: number;
  name: string;
  description: string;
  synonyms: string[];
};

const cachedAreasByLocale = new Map<string, ProfessionArea[]>();

const COPY = {
  uz: {
    heading: "Bu kasb uchun eng kerakli 6 ko'nikma",
    selectLabel: "Kasb papkasini tanlang",
    selectPlaceholder: "Kasb tanlang (125 ta shablon)...",
    loadingAreas: "Kasblar yuklanmoqda...",
    loading: "Shablon yuklanmoqda...",
    added: "Qo'shilgan",
    hint: "Istalgan ko'nikmani bosing — CV ga qo'shiladi. O'zingiz ham qo'shimcha yozishingiz mumkin.",
  },
  kk: {
    heading: "Bul kásip ushın eń kerekli 6 kónlikpe",
    selectLabel: "Kásip papkasın tańlań",
    selectPlaceholder: "Kásip tańlań (125 shablon)...",
    loadingAreas: "Kásipler júklenbekte...",
    loading: "Shablon júklenbekte...",
    added: "Qosılǵan",
    hint: "Qálegen kónlikpeni basıń — CV ǵa qosıladı. Ózińiz de qosımsha jaza alasız.",
  },
  ru: {
    heading: "6 самых нужных навыков для этой профессии",
    selectLabel: "Выберите профессию",
    selectPlaceholder: "Выберите профессию (125 шаблонов)...",
    loadingAreas: "Загрузка профессий...",
    loading: "Загрузка шаблона...",
    added: "Добавлено",
    hint: "Нажмите на навык, чтобы добавить его в резюме, или введите свой.",
  },
  en: {
    heading: "Top 6 essential skills for this profession",
    selectLabel: "Choose profession",
    selectPlaceholder: "Select a profession (125 templates)...",
    loadingAreas: "Loading professions...",
    loading: "Loading template...",
    added: "Added",
    hint: "Click any skill chip to add it to your CV, or type your own.",
  },
} as const;

export function ProfessionSkillPicker({
  cvTitle,
  currentSkillsText,
  onAddSkill,
  initialAreas = [],
}: {
  cvTitle: string;
  currentSkillsText: string;
  onAddSkill: (skillName: string) => void;
  initialAreas?: ProfessionArea[];
}) {
  const locale = useLocale();
  const lang =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const t = COPY[lang];

  const [areas, setAreas] = useState<ProfessionArea[]>(() => {
    if (initialAreas.length > 0) {
      cachedAreasByLocale.set(lang, initialAreas);
      return initialAreas;
    }
    return cachedAreasByLocale.get(lang) ?? [];
  });
  const [loadingAreas, setLoadingAreas] = useState(areas.length === 0);
  const [selectedProfId, setSelectedProfId] = useState("");
  const [skills, setSkills] = useState<TemplateSkill[]>([]);
  const [loading, setLoading] = useState(false);
  const fetchingRef = useRef(false);

  const applyAreas = useCallback(
    (nextAreas: ProfessionArea[]) => {
      if (nextAreas.length === 0) return;
      cachedAreasByLocale.set(lang, nextAreas);
      setAreas(nextAreas);
      setLoadingAreas(false);
      if (!selectedProfId && cvTitle.trim().length >= 3) {
        const lower = cvTitle.toLowerCase();
        for (const a of nextAreas) {
          const hit = a.professions.find(
            (p) =>
              p.hasSkillTemplate &&
              (lower.includes(p.name.toLowerCase()) ||
                p.name.toLowerCase().includes(lower)),
          );
          if (hit) {
            setSelectedProfId(hit.id);
            break;
          }
        }
      }
    },
    [cvTitle, lang, selectedProfId],
  );

  const fetchAreas = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoadingAreas(true);
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetch(`/api/professions?locale=${lang}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = (await res.json()) as { areas?: ProfessionArea[] };
          if (Array.isArray(data.areas) && data.areas.length > 0) {
            applyAreas(data.areas);
            return;
          }
        } catch {
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
          }
        }
      }
    } finally {
      fetchingRef.current = false;
      setLoadingAreas(false);
    }
  }, [applyAreas, lang]);

  useEffect(() => {
    if (initialAreas.length > 0) {
      applyAreas(initialAreas);
      return;
    }
    const cached = cachedAreasByLocale.get(lang);
    if (cached && cached.length > 0) {
      applyAreas(cached);
      return;
    }
    void fetchAreas();
  }, [applyAreas, fetchAreas, initialAreas, lang]);

  useEffect(() => {
    if (!selectedProfId) {
      setSkills([]);
      return;
    }
    let active = true;
    setLoading(true);
    fetch(
      `/api/professions/${encodeURIComponent(selectedProfId)}/skill-template?locale=${lang}`,
    )
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: { skills?: TemplateSkill[] }) => {
        if (!active) return;
        setSkills(data.skills ?? []);
      })
      .catch(() => {
        if (active) setSkills([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedProfId, lang]);

  const currentTokens = useMemo(
    () =>
      currentSkillsText
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    [currentSkillsText],
  );

  function isSkillAlreadyAdded(sk: TemplateSkill): boolean {
    const targets = [
      sk.name.toLowerCase(),
      ...sk.synonyms.map((s) => s.toLowerCase()),
    ];
    return currentTokens.some((tok) =>
      targets.some(
        (trg) =>
          tok === trg ||
          (tok.length >= 4 &&
            trg.length >= 4 &&
            (tok.includes(trg) || trg.includes(tok))),
      ),
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#e4d8cf] bg-[#fbf7f4] p-4 dark:border-[#d84f0e] dark:bg-[#16110e]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-[#161210] dark:text-[#f9f3ef]">
          {t.heading}
        </p>
        <select
          aria-label={t.selectLabel}
          value={selectedProfId}
          onFocus={() => {
            if (areas.length === 0) void fetchAreas();
          }}
          onPointerDown={() => {
            if (areas.length === 0) void fetchAreas();
          }}
          onChange={(e) => setSelectedProfId(e.target.value)}
          className="h-9 max-w-[260px] cursor-pointer rounded-xl border border-[#e4d8cf] bg-white px-2.5 text-xs font-bold text-[#1d1816] outline-none focus:border-[#d8530e] dark:border-[#d8500e] dark:bg-[#181210] dark:text-[#f9f4f0]"
        >
          <option value="">
            {loadingAreas && areas.length === 0
              ? t.loadingAreas
              : t.selectPlaceholder}
          </option>
          {areas.map((area) => {
            const profs = area.professions.filter((p) => p.hasSkillTemplate);
            if (profs.length === 0) return null;
            return (
              <optgroup key={area.id} label={area.name}>
                {profs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </div>

      {loading ? (
        <p className="text-xs text-[#6f6a66] dark:text-[#a29b96]">
          {t.loading}
        </p>
      ) : skills.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {skills.map((sk) => {
              const added = isSkillAlreadyAdded(sk);
              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => onAddSkill(sk.name)}
                  className={`flex cursor-pointer flex-col items-start rounded-xl border p-2.5 text-left transition ${
                    added
                      ? "border-[#d8530e] bg-[#f5e9e0] dark:border-[#f28237] dark:bg-[#35231b]"
                      : "border-[#e8ddd5] bg-white hover:border-[#d8530e] dark:border-[#d84f0e] dark:bg-[#181210] dark:hover:border-[#f28237]"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#181412] dark:text-[#faf6f3]">
                      {sk.position}. {sk.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        added
                          ? "bg-[#d8520e] text-white dark:bg-[#f17a2b] dark:text-white"
                          : "bg-[#f7f0eb] text-[#d94f0c] dark:bg-[#2c1e17] dark:text-[#f2853b]"
                      }`}
                    >
                      {added ? `✓ ${t.added}` : "+"}
                    </span>
                  </div>
                  <span className="mt-1 text-[11px] leading-snug text-[#625d59] dark:text-[#b0aaa5]">
                    {sk.description}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#706b67] dark:text-[#a09a96]">
            {t.hint}
          </p>
        </>
      ) : null}
    </div>
  );
}
