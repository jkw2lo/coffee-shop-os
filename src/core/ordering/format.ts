import { fill, type T } from "@/i18n/translate";
import { formatMoney } from "@/core/money";
import { formatShopDate } from "@/core/playbook/time";
import { formatNumber } from "@/core/recipes/format";

/** Plain-text order a shop can email or read over the phone, in the sender's language. */
export function buildOrderText(
  o: {
    shopName: string;
    vendorName: string;
    repName: string;
    accountNumber: string;
    expectedDate: string | null;
    note: string;
    lines: { itemName: string; sku: string; packDescription: string; packsOrdered: number; packPrice: number }[];
  },
  t: T = (s, v) => fill(s, v),
  locale?: string,
): string {
  const lines = o.lines.filter((l) => l.packsOrdered > 0);
  const total = lines.reduce((s, l) => s + l.packsOrdered * l.packPrice, 0);
  const first = o.repName ? o.repName.split(" ")[0] : "";
  const intro = [t("Here's our order from {shop}", { shop: o.shopName })];
  if (o.accountNumber) intro.push(t("(account {account})", { account: o.accountNumber }));
  if (o.expectedDate) intro.push(t("for delivery {date}", { date: formatShopDate(o.expectedDate, { locale }) }));
  return [
    first ? t("Hi {name},", { name: first }) : t("Hi,"),
    "",
    `${intro.join(" ")}:`,
    "",
    ...lines.map(
      (l) =>
        `- ${formatNumber(l.packsOrdered)} × ${l.itemName} (${l.packDescription})${l.sku ? ` #${l.sku}` : ""}`,
    ),
    "",
    t("Estimated total: {total}", { total: formatMoney(total) }),
    ...(o.note ? ["", o.note] : []),
    "",
    t("Please confirm. Thank you!"),
  ].join("\n");
}
