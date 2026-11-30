"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { AiLimitForm } from "./ai-limit-form";

export function AiLimitModalButton({ initial }: { initial: number }) {
  const t = useTranslations("AdminStudio");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 h-10 w-full cursor-pointer rounded-xl border border-[#d8530e]/40 bg-transparent text-xs font-extrabold text-[#d94f0d] transition hover:bg-[#f6ede6] dark:border-[#f28237]/45 dark:text-[#f2853b] dark:hover:bg-[#2e1f18]"
      >
        {t("changeLimitBtn")}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#e4d8cf] bg-white p-6 shadow-2xl dark:border-[#d8520e] dark:bg-[#15100e]"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-base font-extrabold text-[#181412] dark:text-[#faf6f3]">
                {t("changeLimitModalTitle")}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("close")}
                className="cursor-pointer rounded-lg px-2 py-1 text-sm font-bold text-[#6f6a66] hover:bg-[#f6f1ee] dark:text-[#b2aca7] dark:hover:bg-[#211a17]"
              >
                ✕
              </button>
            </div>
            <AiLimitForm initial={initial} />
          </div>
        </div>
      ) : null}
    </>
  );
}
