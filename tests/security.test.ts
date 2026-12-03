import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { POST as forgot } from "@/app/api/auth/forgot/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as reset } from "@/app/api/auth/reset/route";
import { GET as getCv, PUT as putCv } from "@/app/api/cv/me/route";
import { GET as getPdf } from "@/app/api/cv/me/pdf/route";
import { PATCH as patchVisibility } from "@/app/api/cv/me/visibility/route";
import { CODE_DAILY_MAX_FAILURES } from "@/backend/auth/email-code";
import { NextRequest, NextResponse } from "next/server";
import { POST as uploadLogo } from "@/app/api/company/me/logo/route";
import { createSession } from "@/backend/auth/session";
import { buildCsp, createNonce } from "@/backend/http/csp";
import { db } from "@/backend/db";
import {
  getRequest,
  grantPersonality,
  jsonRequest,
  lastMailedCode,
  sessionCookie,
} from "./helpers";
import { sentMails } from "./mail-outbox";

const ctx = undefined as never;
const PASSWORD = "parol-12345";

async function student(email: string) {
  await register(
    jsonRequest("/api/auth/register", {
      email,
      password: PASSWORD,
      role: "STUDENT",
      consent: true,
      locale: "uz",
    }),
    ctx,
  );
  const res = await login(
    jsonRequest("/api/auth/login", { email, password: PASSWORD }),
    ctx,
  );
  await grantPersonality({ email });
  return sessionCookie(res)!;
}

function cvBody(goal: string) {
  return {
    language: "en",
    workTypes: [],
    data: {
      fullName: "Ism Familiya",
      contact: { email: null, phone: null },
      goal,
      location: null,
      education: [],
      experience: [],
      skills: ["React"],
      languages: [],
      certificates: [],
    },
  };
}

/** Kodni 60 soniyalik kutishsiz qayta so'rash uchun oxirgi kodni "eskirtiramiz". */
async function skipResendCooldown(email: string) {
  await db.emailCode.updateMany({
    where: { user: { email } },
    data: { createdAt: new Date(Date.now() - 2 * 60_000) },
  });
}

describe("har bir API endpoint ruxsatni serverda tekshiradi", () => {
  const apiDir = path.join(process.cwd(), "src/app/api");
  const routes: string[] = [];
  (function walk(dir: string) {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name === "route.ts") routes.push(path.relative(apiDir, full));
    }
  })(apiDir);
  // Ochiq endpointlar: kirishdan oldingi auth amallari va sog'liq tekshiruvi.
  const PUBLIC = new Set([
    "auth/forgot/route.ts",
    "auth/login/route.ts",
    "auth/logout/route.ts",
    "auth/register/route.ts",
    "auth/reset/route.ts",
    "health/route.ts",
    // Kirishdan oldingi 2-bosqich: imzolangan challenge token + emaildagi kod.
    "auth/login/verify-2fa/route.ts",
    // Faqat tasdiqlangan va faol kompaniya logosi, turi baytlardan tekshiriladi.
    "companies/[id]/logo/route.ts",
    // Server-server: CRON_SECRET (Bearer, timingSafeEqual).
    "cron/fifteen-days/route.ts",
    // To'lov provayderi webhooklari: Click imzosi (sign_string), Payme Basic auth.
    "payments/click/route.ts",
    "payments/payme/route.ts",
    // Prod da o'chiq (NODE_ENV/ENABLE_TEST_PAYMENTS); ichida currentUser + to'lov egasi tekshiriladi.
    "payments/test-complete/route.ts",
    // Ommaviy kataloglar (kasblar, shaxsiyat turlari): shaxsiy ma'lumot yo'q.
    "personality-types/route.ts",
    "professions/[id]/skill-template/route.ts",
    "professions/route.ts",
    "professions/suggestions/route.ts",
  ]);

  it.each(routes.filter((file) => !PUBLIC.has(file)))(
    "%s requireRole chaqiradi",
    (file) => {
      const source = readFileSync(path.join(apiDir, file), "utf8");
      expect(source).toMatch(/require(Role|Company|ApprovedCompany)\(request/);
    },
  );

  it("CV ni ID bo'yicha faqat tasdiqlangan kompaniya ochadi", () => {
    // skill-fit CV hujjatini bermaydi (faqat "4 / 6" soni): egasi, admin yoki tasdiqlangan kompaniya.
    const byId = routes.filter(
      (file) => file.startsWith("cv/[") && !file.endsWith("skill-fit/route.ts"),
    );
    expect(byId.length).toBeGreaterThan(0);
    for (const file of byId) {
      const source = readFileSync(path.join(apiDir, file), "utf8");
      expect(source).toMatch(/requireApprovedCompany\(request\)/);
      expect(source).toMatch(/loadVisibleCvDocument\(/);
    }
  });

  it("saralash va qaror endpointlari faqat tasdiqlangan kompaniya uchun, faqat o'z talabi", () => {
    const matching = routes.filter((file) =>
      /^vacancies\/\[id\]\/(match|candidates)/.test(file),
    );
    expect(matching).toHaveLength(4);
    for (const file of matching) {
      const source = readFileSync(path.join(apiDir, file), "utf8");
      expect(source).toMatch(/requireApprovedCompany\(request\)/);
      expect(source).toMatch(
        /(getOwnVacancy|setDecision)\(company\.id|companyId: company\.id/,
      );
    }
  });

  it("admin endpointlari faqat ADMIN roli uchun", () => {
    const admin = routes.filter((file) => file.startsWith("admin/"));
    expect(admin.length).toBeGreaterThanOrEqual(7);
    for (const file of admin) {
      const source = readFileSync(path.join(apiDir, file), "utf8");
      const handlers =
        source.match(/export const (GET|POST|PUT|PATCH|DELETE)/g) ?? [];
      const checks = source.match(/requireRole\(request, "ADMIN"\)/g) ?? [];
      expect(checks.length, file).toBe(handlers.length);
    }
  });
});

describe("talaba boshqa talabaning CV sini ko'ra olmaydi", () => {
  it("GET, PDF, ko'rinish va saqlash faqat o'z CV siga ta'sir qiladi", async () => {
    const alice = await student("alice@test.local");
    await putCv(
      jsonRequest("/api/cv/me", cvBody("Alice maqsadi"), {
        cookie: alice,
        method: "PUT",
      }),
      ctx,
    );
    const aliceUser = await db.user.findUniqueOrThrow({
      where: { email: "alice@test.local" },
    });
    const bob = await student("bob@test.local");

    // URL dagi userId e'tiborga olinmaydi.
    const res = await getCv(
      getRequest(`/api/cv/me?userId=${aliceUser.id}`, bob),
      ctx,
    );
    expect((await res.json()).cv).toBeNull();
    expect((await getPdf(getRequest("/api/cv/me/pdf", bob), ctx)).status).toBe(
      409,
    );
    const patch = await patchVisibility(
      jsonRequest(
        "/api/cv/me/visibility",
        { isVisible: true },
        { cookie: bob, method: "PATCH" },
      ),
      ctx,
    );
    expect(patch.status).toBe(409);

    await putCv(
      jsonRequest("/api/cv/me", cvBody("Bob maqsadi"), {
        cookie: bob,
        method: "PUT",
      }),
      ctx,
    );
    const aliceCv = await db.cv.findFirstOrThrow({
      where: { userId: aliceUser.id },
    });
    expect(aliceCv.isVisible).toBe(false);
    expect((aliceCv.data as { goal: string }).goal).toBe("Alice maqsadi");
    expect(await db.cv.count()).toBe(2);
  });
});

describe("parol tiklash kodi API javobida chiqmaydi", () => {
  it("register, forgot, reset javoblarida kod yo'q", async () => {
    const email = "kod@test.local";
    const responses: Response[] = [];
    responses.push(
      await register(
        jsonRequest("/api/auth/register", {
          email,
          password: PASSWORD,
          role: "STUDENT",
          consent: true,
          locale: "uz",
        }),
        ctx,
      ),
    );
    responses.push(
      await forgot(jsonRequest("/api/auth/forgot", { email }), ctx),
    );
    responses.push(
      await reset(
        jsonRequest("/api/auth/reset", {
          email,
          code: "000000",
          password: "yangi-parol-123",
        }),
        ctx,
      ),
    );
    await skipResendCooldown(email);
    responses.push(
      await forgot(jsonRequest("/api/auth/forgot", { email }), ctx),
    );
    responses.push(
      await reset(
        jsonRequest("/api/auth/reset", {
          email,
          code: lastMailedCode(),
          password: "yangi-parol-123",
        }),
        ctx,
      ),
    );

    const codes = sentMails.map((mail) => mail.text.match(/\b\d{6}\b/)![0]);
    expect(codes).toHaveLength(2);
    for (const response of responses) {
      const text =
        (await response.text()) +
        JSON.stringify([...response.headers.entries()]);
      for (const code of codes) expect(text).not.toContain(code);
    }
  });

  it("kunlik noto'g'ri urinishlar chegarasi yangi kod bilan ham ishlaydi", async () => {
    const email = "brute@test.local";
    await register(
      jsonRequest("/api/auth/register", {
        email,
        password: PASSWORD,
        role: "STUDENT",
        consent: true,
        locale: "uz",
      }),
      ctx,
    );
    const attempt = (code: string, ip: string) =>
      reset(
        jsonRequest(
          "/api/auth/reset",
          { email, code, password: "yangi-parol-123" },
          { ip },
        ),
        ctx,
      );
    let failures = 0;
    while (failures < CODE_DAILY_MAX_FAILURES) {
      await skipResendCooldown(email);
      await forgot(jsonRequest("/api/auth/forgot", { email }), ctx);
      for (let i = 0; i < 5 && failures < CODE_DAILY_MAX_FAILURES; i++) {
        await attempt("999999", `10.1.${failures}.1`);
        failures++;
      }
    }
    await skipResendCooldown(email);
    await forgot(jsonRequest("/api/auth/forgot", { email }), ctx);
    const res = await attempt(lastMailedCode(), "10.9.9.9");
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe("CODE_DAILY_LIMIT");
  });
});

describe("bloklangan foydalanuvchi", () => {
  it("kira olmaydi, CV ga yo'li yo'q, parol tiklash xati ketmaydi", async () => {
    const cookie = await student("blok@test.local");
    await db.user.update({
      where: { email: "blok@test.local" },
      data: { status: "BLOCKED" },
    });
    const res = await login(
      jsonRequest("/api/auth/login", {
        email: "blok@test.local",
        password: PASSWORD,
      }),
      ctx,
    );
    expect(res.status).toBe(403);
    expect(sessionCookie(res)).toBeUndefined();
    expect((await getCv(getRequest("/api/cv/me", cookie), ctx)).status).toBe(
      401,
    );
    expect(
      (await getPdf(getRequest("/api/cv/me/pdf", cookie), ctx)).status,
    ).toBe(401);

    const mailsBefore = sentMails.length;
    await skipResendCooldown("blok@test.local");
    await forgot(
      jsonRequest("/api/auth/forgot", { email: "blok@test.local" }),
      ctx,
    );
    expect(sentMails.length).toBe(mailsBefore);
  });
});

/** /api/cv/me ning tana chegarasi (rasm data URL tufayli umumiy MAX_JSON_BYTES dan katta). */
const CV_ME_MAX_BYTES = 700_000;

it("juda katta so'rov tanasi o'qilmaydi (413)", async () => {
  const cookie = await student("katta@test.local");
  const res = await putCv(
    jsonRequest("/api/cv/me", cvBody("x".repeat(CV_ME_MAX_BYTES)), {
      cookie,
      method: "PUT",
    }),
    ctx,
  );
  expect(res.status).toBe(413);
  expect((await res.json()).error).toBe("PAYLOAD_TOO_LARGE");
});

/** Content-Length siz (chunked) tana: hajm oldindan noma'lum. */
function chunkedRequest(
  url: string,
  bytes: number,
  cookie: string,
  contentType: string,
) {
  let sent = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= bytes) return controller.close();
      const chunk = new Uint8Array(Math.min(64_000, bytes - sent)).fill(120);
      sent += chunk.byteLength;
      controller.enqueue(chunk);
    },
  });
  return {
    request: new NextRequest(`http://localhost:3000${url}`, {
      method: url.includes("logo") ? "POST" : "PUT",
      headers: { cookie, "content-type": contentType },
      body: stream,
      duplex: "half",
    } as unknown as ConstructorParameters<typeof NextRequest>[1]),
    sent: () => sent,
  };
}

it("Content-Length siz katta tana ham chegarada to'xtaydi (JSON va logo)", async () => {
  const cookie = await student("chunk@test.local");
  const json = chunkedRequest(
    "/api/cv/me",
    5_000_000,
    cookie,
    "application/json",
  );
  const res = await putCv(json.request, ctx);
  expect(res.status).toBe(413);
  // 5 MB ning hammasi o'qilmadi.
  expect(json.sent()).toBeLessThan(CV_ME_MAX_BYTES + 200_000);

  const company = await db.user.create({
    data: {
      email: "logo@test.local",
      passwordHash: "x",
      role: "COMPANY",
      emailVerifiedAt: new Date(),
    },
  });
  const response = NextResponse.json({});
  await createSession(response, company.id);
  const logo = chunkedRequest(
    "/api/company/me/logo",
    5_000_000,
    sessionCookie(response)!,
    "multipart/form-data; boundary=x",
  );
  const logoRes = await uploadLogo(logo.request, ctx);
  expect(logoRes.status).toBe(413);
  expect((await logoRes.json()).error).toBe("FILE_TOO_LARGE");
  expect(logo.sent()).toBeLessThan(1_300_000);
});

it("X-Forwarded-For ning birinchi qiymatini almashtirib rate limit ni aylanib bo'lmaydi", async () => {
  const statuses: number[] = [];
  for (let i = 0; i < 12; i++) {
    const res = await login(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          // Mijoz o'zi yozgan qiymat + proxy qo'shgan haqiqiy IP.
          "x-forwarded-for": `1.2.3.${i}, 10.9.9.9`,
        },
        body: JSON.stringify({
          email: "yoq@test.local",
          password: "notogri-parol",
        }),
      }),
      ctx,
    );
    statuses.push(res.status);
  }
  // Bitta email uchun 10 ta urinishdan keyin 429 (IP almashsa ham).
  expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true);
  expect(statuses.slice(10)).toEqual([429, 429]);
});

describe("IP almashtirib aylanib o'tib bo'lmaydigan chegaralar", () => {
  it("bitta akkauntga turli IP lardan parol tanlash to'xtatiladi", async () => {
    await student("nishon@test.local");
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) {
      const res = await login(
        jsonRequest(
          "/api/auth/login",
          { email: "nishon@test.local", password: "notogri-parol" },
          { ip: `10.1.${i}.1` },
        ),
        ctx,
      );
      statuses.push(res.status);
    }
    // student() da 1 ta muvaffaqiyatli kirish bo'ldi: 19 ta 401, keyin 429.
    expect(statuses.slice(0, 19).every((status) => status === 401)).toBe(true);
    expect(statuses.slice(19)).toEqual([429, 429]);
    // To'g'ri parol bilan ham hozircha kirib bo'lmaydi (bruteforce oynasi yopiq).
    const ok = await login(
      jsonRequest(
        "/api/auth/login",
        { email: "nishon@test.local", password: PASSWORD },
        { ip: "10.9.9.9" },
      ),
      ctx,
    );
    expect(ok.status).toBe(429);
  });

  it("parol tiklash xati bitta emailga turli IP lardan ham cheklangan", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await forgot(
        jsonRequest(
          "/api/auth/forgot",
          { email: "yoq@test.local" },
          { ip: `10.2.${i}.1` },
        ),
        ctx,
      );
      statuses.push(res.status);
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });
});

it("API javoblari standart holatda keshlanmaydi", async () => {
  const cookie = await student("kesh@test.local");
  const res = await getCv(getRequest("/api/cv/me", cookie), ctx);
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("no-store");
  const unauth = await getCv(getRequest("/api/cv/me"), ctx);
  expect(unauth.status).toBe(401);
  expect(unauth.headers.get("cache-control")).toBe("no-store");
});

it("route va sahifalarda faqat bazadagi (umumiy) rate limit ishlatiladi", () => {
  // Xotiradagi rateLimit() serverless da (Vercel) har nusxada alohida: AI va boshqa
  // chegaralarni chetlab o'tish mumkin. Faqat rateLimitDistributed() ishlatiladi.
  const offenders: string[] = [];
  (function walk(dir: string) {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.tsx?$/.test(name)) {
        const src = readFileSync(full, "utf8");
        if (/(?<![\w.])rateLimit\(/.test(src)) offenders.push(full);
      }
    }
  })(path.join(process.cwd(), "src/app"));
  expect(offenders).toEqual([]);
});

it("sahifalar CSP si har so'rovga yangi nonce bilan, unsafe-inline siz", () => {
  // Middleware (src/middleware.ts) shu funksiyalarni chaqiradi; brauzerda tekshirilgan (3-bosqich).
  const policies = [0, 1].map(() =>
    buildCsp({ nonce: createNonce(), isDev: false }),
  );
  for (const csp of policies) {
    const script = csp.split("; ").find((d) => d.startsWith("script-src"));
    expect(script).toMatch(/'nonce-[A-Za-z0-9+/=]{20,}' 'strict-dynamic'$/);
    expect(script).not.toContain("unsafe-inline");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  }
  expect(policies[0]).not.toBe(policies[1]);
  expect(
    readFileSync(path.join(process.cwd(), "src/middleware.ts"), "utf8"),
  ).toMatch(/buildCsp\(\{\s*nonce/);
});
