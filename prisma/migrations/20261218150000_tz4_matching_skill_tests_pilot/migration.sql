-- TZ-4: Vacancy PAUSED status, candidatesNeeded, minMatchPct, PlatformSetting, SkillTestResult
ALTER TYPE "VacancyStatus" ADD VALUE IF NOT EXISTS 'PAUSED';

ALTER TABLE "Vacancy" ADD COLUMN IF NOT EXISTS "candidatesNeeded" INTEGER NOT NULL DEFAULT 5;
ALTER TABLE "Vacancy" ADD COLUMN IF NOT EXISTS "minMatchPct" INTEGER NOT NULL DEFAULT 50;

CREATE TABLE IF NOT EXISTS "PlatformSetting" (
  "key" TEXT NOT NULL,
  "value" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("key")
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SkillTestLevel') THEN
    CREATE TYPE "SkillTestLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "SkillTestResult" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "skillKey" TEXT NOT NULL,
  "skillName" TEXT NOT NULL,
  "score" INTEGER NOT NULL,
  "total" INTEGER NOT NULL DEFAULT 10,
  "level" "SkillTestLevel" NOT NULL,
  "testedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SkillTestResult_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SkillTestResult_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "SkillTestResult_userId_skillKey_key" ON "SkillTestResult"("userId", "skillKey");
CREATE INDEX IF NOT EXISTS "SkillTestResult_userId_idx" ON "SkillTestResult"("userId");
CREATE INDEX IF NOT EXISTS "SkillTestResult_skillKey_level_idx" ON "SkillTestResult"("skillKey", "level");
