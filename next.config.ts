import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { buildCsp } from "./src/backend/http/csp";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Sahifalar CSP ni middleware dan oladi (har so'rovga nonce, `unsafe-inline` siz).
// Bu yerdagisi faqat middleware o'tmaydigan yo'llar uchun (API, /_next, public fayllar).
// HTTPS domenda upgrade-insecure-requests (lokal http://localhost dagi prod sinovini buzmaslik uchun faqat APP_URL https bo'lsa).
const staticCsp = buildCsp({
  isDev: process.env.NODE_ENV !== "production",
  httpsOnly: process.env.APP_URL?.startsWith("https://"),
});

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Siqish (gzip) Caddy da: Node faqat sahifa chizish bilan band bo'lsin (yuklama sinovi, 2.6).
  compress: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Brauzer faqat HTTPS orqali kelgan javobda hisobga oladi (localhost/http da e'tiborsiz).
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          { key: "X-Frame-Options", value: "DENY" },
          // Boshqa oyna (window.opener) orqali sahifaga ta'sir qilishning oldini oladi.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
        ],
      },
      {
        // Sahifa yo'llari (middleware matcher) bu yerga tushmaydi: ularda nonce li CSP.
        source: "/:path((?:api|_next|_vercel)/.*|.*\\..*)",
        headers: [{ key: "Content-Security-Policy", value: staticCsp }],
      },
    ];
  },
  // Chromium boshqaruvchisi bundle ga kirmaydi; standalone/Vercel ga node_modules dan olinadi.
  serverExternalPackages: ["playwright-core", "@sparticuz/chromium", "exceljs"],
  // PDF ga joylanadigan shriftlar va Vercel serverless Chromium binarilari obrazga tushsin.
  outputFileTracingIncludes: {
    "/api/cv/me/pdf": [
      "./node_modules/@fontsource-variable/noto-sans/files/noto-sans-{latin,latin-ext,cyrillic,cyrillic-ext}-wght-normal.woff2",
      "./node_modules/@sparticuz/chromium/bin/**/*",
    ],
    "/api/cv/[id]/pdf": [
      "./node_modules/@fontsource-variable/noto-sans/files/noto-sans-{latin,latin-ext,cyrillic,cyrillic-ext}-wght-normal.woff2",
      "./node_modules/@sparticuz/chromium/bin/**/*",
    ],
  },
};

export default withNextIntl(nextConfig);
