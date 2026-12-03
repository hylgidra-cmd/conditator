import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Integratsiya testlari alohida test bazasida ishlaydi (TEST_DATABASE_URL).
const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgresql://jumis:jumis@localhost:5432/jumis_test?schema=public";

export default defineConfig({
  // Vite 8 (Vitest 5) JSX ni oxc bilan o'giradi; tsconfig dagi "preserve" testda ishlamaydi.
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Next.js tashqarisida "server-only" import xato bermasligi uchun.
      "server-only": fileURLToPath(
        new URL("./tests/stubs/empty.ts", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    globalSetup: ["tests/global-setup.ts"],
    setupFiles: ["tests/setup.ts"],
    fileParallelism: false,
    env: {
      DATABASE_URL: testDatabaseUrl,
      NODE_ENV: "test",
      // Testlar pullik rejim (obuna, CV to'lovi) tekshiruvlarini ham qamraydi.
      NEXT_PUBLIC_PAID_MODE: "true",
      AI_MODEL_CV: "claude-haiku-5-5",
      AI_MODEL_MATCH: "claude-haiku-5-5",
      APP_URL: "http://localhost:3000",
      AUTH_SECRET: "test-secret-0123456789abcdef0123456789abcdef",
      SMTP_HOST: "localhost",
      SMTP_PORT: "1025",
      SMTP_FROM: "Jumis AI <test@jumis.local>",
    },
  },
});
