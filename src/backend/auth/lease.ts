import { randomBytes } from "node:crypto";
import { db } from "@/backend/db";

/**
 * Bir nechta ilova nusxasi (Vercel serverless) uchun qisqa muddatli qulf.
 * `RateLimitBucket` jadvalida `lease:` prefiksli kalit: band bo'lsa va muddati o'tmagan bo'lsa,
 * boshqa nusxa ololmaydi. Jarayon yiqilsa qulf muddat tugagach o'zi bo'shaydi.
 * Baza xatosida qulf berilgan hisoblanadi (xizmat to'xtab qolmasin; jarayon ichidagi qulf baribir bor).
 */
export type Lease = { key: string; release: () => Promise<void> };

export async function tryAcquireLease(
  name: string,
  ttlMs: number,
): Promise<Lease | null> {
  const key = `lease:${name}`.slice(0, 240);
  // Egasi belgisi: faqat o'z qulfini bo'shatadi (muddat o'tib, boshqa nusxa olgan bo'lsa tegmaydi).
  const owner = randomBytes(4).readUInt32BE(0) & 0x7fffffff;
  const until = new Date(Date.now() + ttlMs);
  try {
    const rows = await db.$queryRaw<Array<{ key: string }>>`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
      VALUES (${key}, ${owner}, ${until})
      ON CONFLICT ("key") DO UPDATE SET "count" = ${owner}, "resetAt" = ${until}
        WHERE "RateLimitBucket"."resetAt" <= NOW()
      RETURNING "key"
    `;
    if (rows.length === 0) return null;
  } catch {
    return { key, release: async () => {} };
  }
  return {
    key,
    release: async () => {
      await db.rateLimitBucket
        .deleteMany({ where: { key, count: owner } })
        .catch(() => undefined);
    },
  };
}

/** Qulf bo'shashini `waitMs` gacha kutadi; olinsa qaytaradi, aks holda null. */
export async function acquireLease(
  name: string,
  ttlMs: number,
  waitMs: number,
  pollMs = 1000,
): Promise<Lease | null> {
  const deadline = Date.now() + waitMs;
  for (;;) {
    const lease = await tryAcquireLease(name, ttlMs);
    if (lease || Date.now() + pollMs > deadline) return lease;
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
}
