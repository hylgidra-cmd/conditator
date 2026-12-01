import { NextResponse } from "next/server";
import { requireRole } from "@/backend/auth/session";
import { readLogo } from "@/backend/company/logo";
import { db } from "@/backend/db";
import { ApiError } from "@/backend/http/errors";
import { route } from "@/backend/http/route";

export const GET = route<{ params: Promise<{ id: string }> }>(
  async (request, { params }) => {
    const user = await requireRole(request);
    const { id } = await params;

    const payment = await db.payment.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        transactionDetails: true,
      },
    });

    if (!payment) {
      throw new ApiError(404, "NOT_FOUND");
    }

    if (user.role !== "ADMIN" && payment.userId !== user.id) {
      throw new ApiError(403, "FORBIDDEN");
    }

    const details = payment.transactionDetails as {
      receiptDataUrl?: string;
    } | null;
    const dataUrl = details?.receiptDataUrl;
    if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) {
      throw new ApiError(404, "NOT_FOUND");
    }

    // Turi fayl baytlaridan qayta aniqlanadi: data URL dagi MIME ga ishonilmaydi.
    const image = await readLogo(dataUrl);
    if (!image) {
      throw new ApiError(404, "NOT_FOUND");
    }

    return new NextResponse(new Uint8Array(image.bytes), {
      headers: {
        "Content-Type": image.mime,
        "Content-Disposition": "inline",
        "Cache-Control": "private, max-age=3600",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  },
);
