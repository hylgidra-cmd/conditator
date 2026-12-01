import { createHash, randomBytes } from "node:crypto";
import type { Role, User } from "@prisma/client";
import type { NextRequest, NextResponse } from "next/server";
import { db } from "@/backend/db";
import { ApiError } from "@/backend/http/errors";

export const SESSION_COOKIE = "candidator_session";
export const LEGACY_SESSION_COOKIE = "jumis_session";
export const ACCOUNTS_COOKIE = "candidator_accounts";
const SESSION_TTL_MS = 7 * 24 * 60 * 60_000;
const ACCOUNTS_TTL_MS = 30 * 24 * 60 * 60_000;
const MAX_BROWSER_ACCOUNTS = 5;

export type SessionUser = Pick<
  User,
  "id" | "email" | "role" | "status" | "locale"
>;

export type BrowserAccount = {
  userId: string;
  email: string;
  role: Role;
  displayName: string;
  isActive: boolean;
};

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export type SessionMeta = {
  userAgent?: string | null;
  ipAddress?: string | null;
};

export function parseAccountsCookie(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item === "string" && item.length >= 16 && item.length <= 200) {
        if (!seen.has(item)) {
          seen.add(item);
          out.push(item);
          if (out.length >= MAX_BROWSER_ACCOUNTS) break;
        }
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function collectTokensFromCookies(
  activeToken: string | undefined,
  accountsRaw: string | undefined,
): string[] {
  const fromList = parseAccountsCookie(accountsRaw);
  const out: string[] = [];
  const seen = new Set<string>();
  if (activeToken && activeToken.length >= 16) {
    seen.add(activeToken);
    out.push(activeToken);
  }
  for (const t of fromList) {
    if (!seen.has(t)) {
      seen.add(t);
      out.push(t);
      if (out.length >= MAX_BROWSER_ACCOUNTS) break;
    }
  }
  return out;
}

export function getBrowserAccountTokens(request: NextRequest): string[] {
  const active =
    request.cookies.get(SESSION_COOKIE)?.value ??
    request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  const accountsRaw = request.cookies.get(ACCOUNTS_COOKIE)?.value;
  return collectTokensFromCookies(active, accountsRaw);
}

export function setSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date,
): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    // localhost da ham brauzerlar Secure cookie ni qabul qiladi; prod da faqat HTTPS.
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export function setAccountsCookie(
  response: NextResponse,
  tokens: string[],
): void {
  const secure = process.env.NODE_ENV === "production";
  const unique = [...new Set(tokens)].slice(0, MAX_BROWSER_ACCOUNTS);
  if (unique.length === 0) {
    clearAccountsCookie(response);
    return;
  }
  response.cookies.set(ACCOUNTS_COOKIE, JSON.stringify(unique), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: new Date(Date.now() + ACCOUNTS_TTL_MS),
  });
}

export function clearAccountsCookie(response: NextResponse): void {
  response.cookies.set(ACCOUNTS_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function createSession(
  response: NextResponse,
  userId: string,
  meta?: SessionMeta,
  existingBrowserTokens: string[] = [],
): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      userAgent: meta?.userAgent ? meta.userAgent.slice(0, 300) : null,
      ipAddress: meta?.ipAddress ? meta.ipAddress.slice(0, 64) : null,
      expiresAt,
    },
  });
  setSessionCookie(response, token, expiresAt);

  // Brauzerdagi boshqa faol akkauntlar sessiyalarini saqlab qolamiz (1 brauzerda 2-5 ta akkaunt).
  const keptTokens: string[] = [token];
  if (existingBrowserTokens.length > 0) {
    const hashToToken = new Map<string, string>();
    for (const existing of existingBrowserTokens) {
      if (existing && existing !== token) {
        hashToToken.set(hashToken(existing), existing);
      }
    }
    if (hashToToken.size > 0) {
      const otherSessions = await db.session.findMany({
        where: {
          tokenHash: { in: [...hashToToken.keys()] },
          expiresAt: { gt: new Date() },
          user: { status: "ACTIVE" },
        },
        select: { tokenHash: true, userId: true },
      });
      const seenUserIds = new Set<string>([userId]);
      for (const sess of otherSessions) {
        if (seenUserIds.has(sess.userId)) continue;
        const raw = hashToToken.get(sess.tokenHash);
        if (raw) {
          seenUserIds.add(sess.userId);
          keptTokens.push(raw);
          if (keptTokens.length >= MAX_BROWSER_ACCOUNTS) break;
        }
      }
    }
  }
  setAccountsCookie(response, keptTokens);
}

export function clearSessionCookie(response: NextResponse): void {
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(LEGACY_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}

export async function deleteSession(token: string | undefined): Promise<void> {
  if (!token) return;
  await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

export async function deleteOtherSessions(
  userId: string,
  currentToken: string | undefined,
): Promise<void> {
  await db.session.deleteMany({
    where: {
      userId,
      ...(currentToken ? { tokenHash: { not: hashToken(currentToken) } } : {}),
    },
  });
}

/** Brauzer cookie laridagi barcha faol akkauntlar ro'yxati (1 klik bilan almashtirish uchun). */
export async function listBrowserAccounts(
  tokens: string[],
  activeToken: string | undefined,
): Promise<{
  accounts: BrowserAccount[];
  validTokens: string[];
}> {
  if (tokens.length === 0) return { accounts: [], validTokens: [] };
  const hashToToken = new Map<string, string>();
  for (const t of tokens) {
    hashToToken.set(hashToken(t), t);
  }
  const activeHash = activeToken ? hashToken(activeToken) : null;
  const rows = await db.session.findMany({
    where: {
      tokenHash: { in: [...hashToToken.keys()] },
      expiresAt: { gt: new Date() },
      user: { status: "ACTIVE" },
    },
    select: {
      tokenHash: true,
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          fullName: true,
          company: { select: { name: true } },
        },
      },
    },
  });

  // Active token birinchi tekshirilishi uchun tartiblaymiz
  rows.sort(
    (a, b) =>
      Number(b.tokenHash === activeHash) - Number(a.tokenHash === activeHash),
  );

  const seenUsers = new Set<string>();
  const accounts: BrowserAccount[] = [];
  const validTokens: string[] = [];

  for (const row of rows) {
    if (seenUsers.has(row.user.id)) continue;
    const raw = hashToToken.get(row.tokenHash);
    if (!raw) continue;
    seenUsers.add(row.user.id);
    validTokens.push(raw);
    const displayName =
      row.user.role === "COMPANY"
        ? row.user.company?.name?.trim() ||
          row.user.fullName?.trim() ||
          row.user.email
        : row.user.fullName?.trim() || row.user.email;
    accounts.push({
      userId: row.user.id,
      email: row.user.email,
      role: row.user.role,
      displayName,
      isActive: row.tokenHash === activeHash,
    });
  }

  return { accounts, validTokens };
}

/** Brauzerda saqlangan boshqa akkauntga o'tish uchun sessiyani tekshirib tokenini qaytaradi. */
export async function resolveSwitchToken(
  tokens: string[],
  targetUserId: string,
): Promise<{ token: string; expiresAt: Date; role: Role } | null> {
  if (tokens.length === 0) return null;
  const hashToToken = new Map<string, string>();
  for (const t of tokens) {
    hashToToken.set(hashToken(t), t);
  }
  const session = await db.session.findFirst({
    where: {
      tokenHash: { in: [...hashToToken.keys()] },
      userId: targetUserId,
      expiresAt: { gt: new Date() },
      user: { status: "ACTIVE" },
    },
    select: {
      tokenHash: true,
      expiresAt: true,
      user: { select: { role: true } },
    },
    orderBy: { expiresAt: "desc" },
  });
  if (!session) return null;
  const raw = hashToToken.get(session.tokenHash);
  if (!raw) return null;
  return {
    token: raw,
    expiresAt: session.expiresAt,
    role: session.user.role,
  };
}

/** Token bo'yicha faol foydalanuvchi. Muddati o'tgan sessiya va bloklangan foydalanuvchi uchun null. */
export async function userFromToken(
  token: string | undefined,
): Promise<SessionUser | null> {
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          locale: true,
        },
      },
    },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await db.session
      .delete({ where: { id: session.id } })
      .catch(() => undefined);
    return null;
  }
  if (session.user.status !== "ACTIVE") return null;
  return session.user;
}

export function getSessionUser(
  request: NextRequest,
): Promise<SessionUser | null> {
  const token =
    request.cookies.get(SESSION_COOKIE)?.value ??
    request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  return userFromToken(token);
}

/**
 * Har bir himoyalangan API endpointning boshida chaqiriladi.
 * Sessiya yo'q bo'lsa 401, rol mos kelmasa 403.
 */
export async function requireRole(
  request: NextRequest,
  ...roles: Role[]
): Promise<SessionUser> {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "UNAUTHORIZED");
  if (roles.length > 0 && !roles.includes(user.role))
    throw new ApiError(403, "FORBIDDEN");
  return user;
}
