import { NextResponse } from "next/server";
import { LIMITS, rateLimitDistributed } from "@/backend/auth/rate-limit";
import { emailOnlySchema } from "@/backend/auth/schemas";
import { requestPasswordReset } from "@/backend/auth/service";
import { parseJson } from "@/backend/http/errors";
import { clientIp } from "@/backend/http/request";
import { route } from "@/backend/http/route";

export const POST = route(async (request) => {
  const ip = clientIp(request);
  await rateLimitDistributed(`send-ip:${ip}`, LIMITS.sendCodeIp);
  const { email } = await parseJson(request, emailOnlySchema);
  await rateLimitDistributed(`send:${ip}:${email}`, LIMITS.sendCode);
  // IP almashtirib bitta manzilga xat yog'dirishning oldini oladi (javob email mavjudligidan qat'i nazar bir xil).
  await rateLimitDistributed(`send-email:${email}`, LIMITS.sendCodeEmail);
  await requestPasswordReset(email);
  // Email bazada bormi-yo'qmi, javob bir xil.
  return NextResponse.json({ ok: true });
});
