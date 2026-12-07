import type { ReactNode } from "react";
import { I18nProvider } from "@/i18n/client";
import { getLocale } from "@/i18n/server";

/** Gives client components below it the reader's language. Render inside Suspense. */
export async function LocaleBoundary({ children }: { children: ReactNode }) {
  return <I18nProvider locale={await getLocale()}>{children}</I18nProvider>;
}
