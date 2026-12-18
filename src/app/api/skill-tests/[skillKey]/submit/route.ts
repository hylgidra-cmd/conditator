import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/backend/auth/session";
import { parseJson } from "@/backend/http/errors";
import { route } from "@/backend/http/route";
import type { SkillTestLocale } from "@/backend/skill-tests/catalog";
import { submitSkillTest } from "@/backend/skill-tests/service";

const submitSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
  locale: z.enum(["uz", "kk", "ru", "en"]).optional(),
});

export const POST = route<{ params: Promise<{ skillKey: string }> }>(
  async (request, context) => {
    const user = await requireRole(request, "STUDENT", "ADMIN");
    const { skillKey } = await context.params;
    const input = await parseJson(request, submitSchema);
    const result = await submitSkillTest(
      user.id,
      skillKey,
      input.answers,
      (input.locale ?? "uz") as SkillTestLocale,
    );
    return NextResponse.json({ result });
  },
);
