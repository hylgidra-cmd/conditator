import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/backend/auth/session";
import { parseJson } from "@/backend/http/errors";
import { route } from "@/backend/http/route";
import { getFreePilotUntil, setFreePilotUntil } from "@/backend/settings/pilot";

const pilotSchema = z.object({
  freePilotUntil: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "INVALID_DATE")
    .nullable()
    .optional(),
});

export const GET = route(async (request) => {
  await requireRole(request, "ADMIN");
  const freePilotUntil = await getFreePilotUntil();
  return NextResponse.json({ freePilotUntil });
});

export const PUT = route(async (request) => {
  await requireRole(request, "ADMIN");
  const input = await parseJson(request, pilotSchema);
  const freePilotUntil = await setFreePilotUntil(input.freePilotUntil ?? null);
  return NextResponse.json({ freePilotUntil });
});
