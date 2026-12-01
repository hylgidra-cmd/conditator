import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getBrowserAccountTokens,
  resolveSwitchToken,
  setAccountsCookie,
  setSessionCookie,
} from "@/backend/auth/session";
import { ApiError, parseJson } from "@/backend/http/errors";
import { route } from "@/backend/http/route";

const switchSchema = z.object({
  userId: z.string().min(1).max(120),
});

export const POST = route(async (request) => {
  const { userId } = await parseJson(request, switchSchema);
  const tokens = getBrowserAccountTokens(request);
  const target = await resolveSwitchToken(tokens, userId);
  if (!target) {
    throw new ApiError(401, "UNAUTHORIZED");
  }
  const response = NextResponse.json({ ok: true, role: target.role });
  setSessionCookie(response, target.token, target.expiresAt);
  setAccountsCookie(response, [
    target.token,
    ...tokens.filter((t) => t !== target.token),
  ]);
  return response;
});
