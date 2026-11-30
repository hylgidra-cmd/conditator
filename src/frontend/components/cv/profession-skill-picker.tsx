"use client";

import { useLocale } from "next-intl";
import { useEffect, useMemo, useState } from "react";

type ProfessionArea = {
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

const COPY = {
  uz: {
    heading: "Bu kasb uchun eng kerakli 6 ko'nikma",
    selectLabel: "Kasb papkasini tanlang",
    selectPlaceholder: "Kasb tanlang (125 ta shablon)...",
    loading: "Shablon yuklanmoqda...",
    added: "Qo'shilgan",
    hint: "Istalgan ko'nikmani bosing — CV ga qo'shiladi. O'zingiz ham qo'shimcha yozishingiz mumkin.",
  },
  kk: {
    heading: "Bul kásip ushın eń kerekli 6 kónlikpe",
    selectLabel: "Kásip papkasın tańlań",
    selectPlaceholder: "Kásip tańlań (125 shablon)...",
    loading: "Shablon júklenbekte...",
    added: "Qosılǵan",
    hint: "Qálegen kónlikpeni basıń — CV ǵa qosıladı. Ózińiz de qosımsha jaza alasız.",
  },
  ru: {
    heading: "6 самых нужных навыков для этой профессии",
    selectLabel: "Выберите профессию",
    selectPlaceholder: "Выберите профессию (125 шаблонов)...",
    loading: "Загрузка шаблона...",
    added: "Добавлено",
    hint: "Нажмите на навык, чтобы добавить его в резюме, или введите свой.",
  },
  en: {
    heading: "Top 6 essential skills for this profession",
    selectLabel: "Choose profession",
    selectPlaceholder: "Select a profession (125 templates)...",
    loading: "Loading template...",
    added: "Added",
    hint: "Click any skill chip to add it to your CV, or type your own.",
  },
} as const;

export function ProfessionSkillPicker({
  cvTitle,
  currentSkillsText,
  onAddSkill,
}: {
  cvTitle: string;
  currentSkillsText: string;
  onAddSkill: (skillName: string) => void;
}) {
  const locale = useLocale();
  const lang =
    locale === "kk" || locale === "ru" || locale === "en" ? locale : "uz";
  const t = COPY[lang];

  const [areas, setAreas] = useState<ProfessionArea[]>([]);
  const [selectedProfId, setSelectedProfId] = useState("");
  const [skills, setSkills] = useState<TemplateSkill[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/professions?locale=${lang}`)
      .then((r) => r.json())
      .then((data: { areas?: ProfessionArea[] }) => {
        if (!active || !data.areas) return;
        setAreas(data.areas);
        // Auto-suggest matching profession from CV title if nothing chosen yet
        if (!selectedProfId && cvTitle.trim().length >= 3) {
          const lower = cvTitle.toLowerCase();
          for (const a of data.areas) {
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
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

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
      .then((r) => r.json())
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
    const targets = [sk.name.toLowerCase(), ...sk.synonyms.map((s) => s.toLowerCase())];
    return currentTokens.some((tok) =>
      targets.some(
        (trg) =>
          tok === trg ||
          (tok.length >= 4 && trg.length >= 4 && (tok.includes(trg) || trg.includes(tok))),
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
          onChange={(e) => setSelectedProfId(e.target.value)}
          className="h-9 max-w-[260px] cursor-pointer rounded-xl border border-[#e4d8cf] bg-white px-2.5 text-xs font-bold text-[#1d1816] outline-none focus:border-[#d8530e] dark:border-[#d8500e] dark:bg-[#181210] dark:text-[#f9f4f0]"
        >
          <option value="">{t.selectPlaceholder}</option>
          {areas.map((area) => (
            <optgroup key={area.id} label={area.name}>
              {area.professions
                .filter((p) => p.hasSkillTemplate)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </optgroup>
          ))}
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
