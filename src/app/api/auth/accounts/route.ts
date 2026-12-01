import { NextResponse } from "next/server";
import {
  getBrowserAccountTokens,
  LEGACY_SESSION_COOKIE,
  listBrowserAccounts,
  SESSION_COOKIE,
  setAccountsCookie,
} from "@/backend/auth/session";
import { route } from "@/backend/http/route";

export const GET = route(async (request) => {
  const activeToken =
    request.cookies.get(SESSION_COOKIE)?.value ??
    request.cookies.get(LEGACY_SESSION_COOKIE)?.value;
  const tokens = getBrowserAccountTokens(request);
  const { accounts, validTokens } = await listBrowserAccounts(
    tokens,
    activeToken,
  );
  const response = NextResponse.json({ accounts });
  if (validTokens.length !== tokens.length) {
    setAccountsCookie(response, validTokens);
  }
  return response;
});
