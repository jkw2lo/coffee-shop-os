import { getLocale } from "@/i18n/server";
import { translator } from "@/i18n/translate";
import { allowedDataset } from "@/lib/data/access";
import { toCsv } from "@/core/data/csv";
import { getMainLocation } from "@/lib/shop";

/** One dataset as a CSV file, with headers in the reader's language. */
export async function GET(_request: Request, ctx: RouteContext<"/api/export/[dataset]">) {
  const { dataset: id } = await ctx.params;
  const dataset = await allowedDataset(id);
  if (!dataset || dataset === "forbidden") return new Response("Not found", { status: 404 });
  const [rows, locale, shop] = await Promise.all([dataset.load(), getLocale(), getMainLocation()]);
  const t = translator(locale);
  const csv = toCsv(
    dataset.columns.map((c) => ({ ...c, header: t(c.label) })),
    rows,
    { timeZone: shop.timezone, yes: t("yes"), no: t("no") },
  );
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: shop.timezone }).format(new Date());
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${dataset.id}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
