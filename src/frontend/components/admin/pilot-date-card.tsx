"use client";

import { useState } from "react";
import { requestJson } from "@/backend/client/api";

export function PilotDateCard({
  initialDate,
}: {
  initialDate: string | null;
}) {
  const [date, setDate] = useState(initialDate ?? "");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function save(nextVal: string | null) {
    setSaving(true);
    setSavedMsg(null);
    const res = await requestJson<{ freePilotUntil: string | null }>(
      "PUT",
      "/api/admin/settings/pilot",
      { freePilotUntil: nextVal },
    );
    setSaving(false);
    if (res.ok) {
      setDate(res.data.freePilotUntil ?? "");
      setSavedMsg("Saqlandi");
    }
  }

  return (
    <div className="rounded-2xl border border-[#eceef5] bg-white p-5 shadow-xs dark:border-[#272730] dark:bg-[#1a1a20]">
      <h2 className="text-sm font-extrabold text-[#18181b] dark:text-[#f4f4f6]">
        Bepul pilot muddati (free_pilot_until)
      </h2>
      <p className="mt-1 text-xs text-[#71717a] dark:text-[#9898a6]">
        Sana kiritilsa kompaniya bannerida tugash sanasi ko&apos;rsatiladi. Bo&apos;sh qoldirilsa faqat &quot;Bepul pilot rejimi&quot; chiqadi.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-9 rounded-xl border border-[#eceef5] bg-[#f7f8fc] px-3 text-xs font-bold text-[#18181b] dark:border-[#272730] dark:bg-[#121216] dark:text-[#f4f4f6]"
        />
        <button
          type="button"
          disabled={saving}
          onClick={() => void save(date || null)}
          className="cursor-pointer rounded-xl bg-[#a5a6f6] px-4 py-2 text-xs font-bold text-[#18181b] hover:bg-[#9192f2] disabled:opacity-50"
        >
          {saving ? "..." : "Saqlash"}
        </button>
        {date ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => void save(null)}
            className="cursor-pointer rounded-xl border border-[#eceef5] px-3 py-2 text-xs font-bold text-[#71717a] hover:bg-[#f7f8fc]"
          >
            Tozalash
          </button>
        ) : null}
        {savedMsg ? (
          <span className="text-xs font-bold text-emerald-700">✓ {savedMsg}</span>
        ) : null}
      </div>
    </div>
  );
}
