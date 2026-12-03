import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { NONCE_HEADER, buildCsp, createNonce } from "./backend/http/csp";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  // Har so'rovga yangi nonce: Next.js o'z skriptlariga so'rovdagi CSP sarlavhasidan oladi,
  // layout esa `x-nonce` dan (mavzu skripti). next-intl so'rov sarlavhalarini o'zi uzatadi.
  const nonce = createNonce();
  const csp = buildCsp({
    nonce,
    isDev: process.env.NODE_ENV !== "production",
    httpsOnly: process.env.APP_URL?.startsWith("https://"),
  });
  request.headers.set(NONCE_HEADER, nonce);
  request.headers.set("Content-Security-Policy", csp);

  const response = intl(request);
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // API, Next.js ichki fayllari va nuqtali fayllar (favicon.ico va h.k.) dan tashqari hamma yo'l.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
