import { NextResponse } from "next/server";
import {
  clearAccountsCookie,
  clearSessionCookie,
  deleteSession,
  getBrowserAccountTokens,
  LEGACY_SESSION_COOKIE,
  listBrowserAccounts,
  resolveSwitchToken,
  SESSION_COOKIE,
  setAccountsCookie,
  setSessionCookie,
} from "@/backend/auth/session";
import { route } from "@/backend/http/route";

export const POST = route(async (request) => {
  let logoutAll = false;
  try {
    const body = (await request.json()) as { all?: boolean } | null;
    logoutAll = Boolean(body?.all);
  } catch {
    // Empty body is fine
  }

  const activeToken =
    request.cookies.get(SESSION_COOKIE)?.value ??
    request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  const allTokens = getBrowserAccountTokens(request);

  if (logoutAll) {
    await Promise.all(allTokens.map((t) => deleteSession(t)));
    const response = NextResponse.json({ ok: true, remaining: 0 });
    clearSessionCookie(response);
    clearAccountsCookie(response);
    return response;
  }

  await deleteSession(activeToken);
  const remainingTokens = allTokens.filter((t) => t !== activeToken);
  const { accounts, validTokens } = await listBrowserAccounts(
    remainingTokens,
    undefined,
  );

  if (accounts.length > 0 && validTokens.length > 0) {
    const nextAccount = accounts[0];
    const nextSession = await resolveSwitchToken(
      validTokens,
      nextAccount.userId,
    );
    if (nextSession) {
      const response = NextResponse.json({
        ok: true,
        remaining: accounts.length,
        switchedToRole: nextSession.role,
      });
      setSessionCookie(response, nextSession.token, nextSession.expiresAt);
      setAccountsCookie(response, validTokens);
      return response;
    }
  }

  const response = NextResponse.json({ ok: true, remaining: 0 });
  clearSessionCookie(response);
  clearAccountsCookie(response);
  return response;
});
