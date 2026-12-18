import { db } from "@/backend/db";

const FREE_PILOT_KEY = "free_pilot_until";

/**
 * Admin panelda kiritilgan bepul pilot muddatini o'qiydi (YYYY-MM-DD yoki null).
 * Agar jadval hali mavjud bo'lmasa yoki sana kiritilmagan bo'lsa, null qaytaradi.
 */
export async function getFreePilotUntil(): Promise<string | null> {
  try {
    const row = await db.platformSetting.findUnique({
      where: { key: FREE_PILOT_KEY },
      select: { value: true },
    });
    const val = row?.value?.trim();
    return val ? val : null;
  } catch {
    return null;
  }
}

export async function setFreePilotUntil(
  value: string | null,
): Promise<string | null> {
  const clean = value?.trim() || null;
  await db.platformSetting.upsert({
    where: { key: FREE_PILOT_KEY },
    create: { key: FREE_PILOT_KEY, value: clean },
    update: { value: clean },
  });
  return clean;
}

/** ISO sanani (YYYY-MM-DD) ko'rinadigan formatga (DD.MM.YYYY) o'tkazadi. */
export function formatPilotDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!m) return isoDate;
  return `${m[3]}.${m[2]}.${m[1]}`;
}
