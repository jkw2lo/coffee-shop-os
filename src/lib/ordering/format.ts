import { formatMoney } from "@/lib/money";
import { formatShopDate } from "@/lib/playbook/time";
import { formatNumber } from "@/lib/recipes/format";

/** Plain-text order a shop can email or read over the phone. */
export function buildOrderText(o: {
  shopName: string;
  vendorName: string;
  repName: string;
  accountNumber: string;
  expectedDate: string | null;
  note: string;
  lines: { itemName: string; sku: string; packDescription: string; packsOrdered: number; packPrice: number }[];
}): string {
  const lines = o.lines.filter((l) => l.packsOrdered > 0);
  const total = lines.reduce((s, l) => s + l.packsOrdered * l.packPrice, 0);
  return [
    `Hi${o.repName ? ` ${o.repName.split(" ")[0]}` : ""},`,
    "",
    `Here's our order from ${o.shopName}${o.accountNumber ? ` (account ${o.accountNumber})` : ""}${
      o.expectedDate ? ` for delivery ${formatShopDate(o.expectedDate)}` : ""
    }:`,
    "",
    ...lines.map(
      (l) =>
        `- ${formatNumber(l.packsOrdered)} × ${l.itemName} (${l.packDescription})${l.sku ? ` #${l.sku}` : ""}`,
    ),
    "",
    `Estimated total: ${formatMoney(total)}`,
    ...(o.note ? ["", o.note] : []),
    "",
    "Please confirm. Thank you!",
  ].join("\n");
}
