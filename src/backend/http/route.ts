import type { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "./errors";
import { assertSameOrigin } from "./request";

type Handler<C> = (request: NextRequest, context: C) => Promise<NextResponse>;

/** API route o'rami: xatolarni yagona formatga keltiradi, o'zgartiruvchi so'rovlarda Origin ni tekshiradi. */
export function route<C = unknown>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      if (request.method !== "GET" && request.method !== "HEAD")
        assertSameOrigin(request);
      return noStoreByDefault(await handler(request, context));
    } catch (error) {
      return noStoreByDefault(errorResponse(error, request));
    }
  };
}

/**
 * API javoblarida shaxsiy ma'lumot bo'lishi mumkin: brauzer va oraliq proksi keshlamasin.
 * Handler o'zi Cache-Control qo'ygan bo'lsa (masalan, ommaviy logo), o'shanisi qoladi.
 */
function noStoreByDefault(response: NextResponse): NextResponse {
  if (!response.headers.has("Cache-Control")) {
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}
