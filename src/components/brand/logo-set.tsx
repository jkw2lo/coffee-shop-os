"use client";

import { Download, Printer } from "lucide-react";
import { useRef, useState } from "react";
import { Button, LinkButton } from "@/components/ui";
import { useT } from "@/i18n/client";
import type { BrandKit } from "@/core/brand/kit";
import { downloadPng, downloadSvg, safeFilename } from "./export";
import { LOGO_VARIANTS, LogoVariantArt, type Variant } from "./logo-variants";

/** Every version of the logo, ready to download, plus the printable brand guide. */
export function LogoSet({ kit }: { kit: BrandKit }) {
  const t = useT();
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(v: Variant, as: "png" | "svg") {
    const svg = refs.current[v.id]?.querySelector("svg");
    if (!svg) return;
    setBusy(`${v.id}-${as}`);
    setError(null);
    try {
      const name = safeFilename(kit.name, "logo", v.id);
      if (as === "png") await downloadPng(svg, v.size, v.size, name);
      else await downloadSvg(svg, v.size, v.size, name);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Export failed."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl bg-white p-4 ring-1 ring-stone-200 sm:flex-row sm:items-center">
        <div className="flex-1">
          <p className="font-semibold text-stone-900">{t("Brand guide")}</p>
          <p className="text-sm text-stone-600">
            {t("One page with your logos, colour codes, fonts and voice. Send it to printers, designers and sign makers so everything matches.")}
          </p>
        </div>
        <LinkButton href="/print/brand-guide" variant="primary">
          <Printer className="size-4" /> {t("Open brand guide")}
        </LinkButton>
      </div>

      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {LOGO_VARIANTS.map((v) => (
          <div key={v.id} className="overflow-hidden rounded-xl bg-white ring-1 ring-stone-200">
            <div
              ref={(el) => {
                refs.current[v.id] = el;
              }}
              className="flex aspect-square items-center justify-center bg-[length:20px_20px] p-6 [background-image:linear-gradient(45deg,#f1ede8_25%,transparent_25%),linear-gradient(-45deg,#f1ede8_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f1ede8_75%),linear-gradient(-45deg,transparent_75%,#f1ede8_75%)] [background-position:0_0,0_10px,10px_-10px,-10px_0] [&>svg]:h-full [&>svg]:w-full"
            >
              <LogoVariantArt kit={kit} v={v} />
            </div>
            <div className="space-y-2 p-3">
              <div>
                <p className="font-medium text-stone-900">{t(v.label)}</p>
                <p className="text-xs text-stone-500">{t(v.hint)}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" disabled={!!busy} onClick={() => save(v, "png")}>
                  <Download className="size-4" /> {busy === `${v.id}-png` ? t("Preparing…") : "PNG"}
                </Button>
                <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => save(v, "svg")}>
                  SVG
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
