"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui";
import { useT } from "@/i18n/client";

/** Copies a prompt for pasting into Claude, for shops without an API key. */
export function CopyPrompt({ prompt, note }: { prompt: string; note: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-lg bg-stone-50 p-3 text-sm ring-1 ring-stone-200">
      <p className="mb-2 text-stone-600">{note}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(prompt);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
          }}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? t("Copied") : t("Copy prompt")}
        </Button>
        <a
          href="https://claude.ai/new"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 font-medium text-brand-800 hover:bg-brand-50 touch:h-10"
        >
          {t("Open Claude")} <ExternalLink className="size-3.5" />
        </a>
      </div>
    </div>
  );
}
