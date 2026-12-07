"use client";

import { useT } from "@/i18n/client";
import type { Vars } from "@/i18n/translate";

/** Translated text, for spots where a server component passes English down. */
export function Tr({ text, vars }: { text: string; vars?: Vars }) {
  return useT()(text, vars);
}
