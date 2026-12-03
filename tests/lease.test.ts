import { describe, expect, it } from "vitest";
import { acquireLease, tryAcquireLease } from "@/backend/auth/lease";
import { db } from "@/backend/db";

describe("bazadagi qulf (nusxalar orasida)", () => {
  it("band qulfni ikkinchi marta olib bo'lmaydi, bo'shatilgach olinadi", async () => {
    const first = await tryAcquireLease("t:1", 60_000);
    expect(first).not.toBeNull();
    expect(await tryAcquireLease("t:1", 60_000)).toBeNull();
    await first!.release();
    const again = await tryAcquireLease("t:1", 60_000);
    expect(again).not.toBeNull();
    await again!.release();
  });

  it("muddati o'tgan qulfni boshqasi oladi; eski egasi uni bo'shata olmaydi", async () => {
    const old = await tryAcquireLease("t:2", 60_000);
    await db.rateLimitBucket.update({
      where: { key: old!.key },
      data: { resetAt: new Date(Date.now() - 1000) },
    });
    const next = await tryAcquireLease("t:2", 60_000);
    expect(next).not.toBeNull();
    await old!.release();
    expect(await tryAcquireLease("t:2", 60_000)).toBeNull();
    await next!.release();
  });

  it("kutish: bo'shagach oladi, bo'shamasa null", async () => {
    const holder = await tryAcquireLease("t:3", 60_000);
    expect(await acquireLease("t:3", 60_000, 150, 50)).toBeNull();
    setTimeout(() => void holder!.release(), 100);
    const waited = await acquireLease("t:3", 60_000, 2000, 50);
    expect(waited).not.toBeNull();
    await waited!.release();
  });

  it("bir vaqtdagi so'rovlardan faqat bittasi oladi", async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => tryAcquireLease("t:4", 60_000)),
    );
    expect(results.filter(Boolean)).toHaveLength(1);
  });
});
