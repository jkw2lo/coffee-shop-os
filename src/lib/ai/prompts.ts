/**
 * Prompts for the optional AI helper. The same text is sent to the API when
 * the shop has a key, or copied for the owner to paste into Claude when not.
 */

export type TrendContext = {
  shopName: string;
  area: string;
  season: string;
  date: string;
  style: string;
  /** Names of drinks and food already on the menu. */
  menu: string[];
  /** Ingredients the shop stocks. */
  pantry: string[];
  locale?: string;
};

/** Asks for the answer in the shop's language. */
function languageLine(locale?: string) {
  return locale === "zh-CN" ? "Write your whole answer in Simplified Chinese." : "";
}

export function trendPrompt(ctx: TrendContext) {
  return [
    `I run a small coffee shop, ${ctx.shopName || "an independent café"}${ctx.area ? `, in ${ctx.area}` : ""}. Today is ${ctx.date} and it is ${ctx.season}.`,
    ctx.style ? `Our style: ${ctx.style}` : "",
    "",
    "Find drinks and food that are trending for cafés right now: seasonal favourites, viral drinks on social media, flavours chains are launching, and anything local to our area. Search the web for what is new in the last few weeks, not evergreen lists.",
    "",
    "Then suggest 3 to 5 ideas that fit a small shop. For each, give a staff name and a customer-facing menu name, why it is trending, a short starting recipe, the main ingredients, what it reuses from what we already stock, how hard it is (easy, medium, hard) and how long the wave is likely to last. Leave out anything we already serve.",
    "",
    `Already on our menu: ${ctx.menu.length ? ctx.menu.join(", ") : "(nothing listed yet)"}.`,
    `We stock: ${ctx.pantry.length ? ctx.pantry.join(", ") : "(nothing listed yet)"}.`,
    languageLine(ctx.locale),
  ]
    .filter((l, i, all) => l !== "" || (i > 0 && all[i - 1] !== "" && i < all.length - 1))
    .join("\n");
}

export function pulsePrompt(snapshot: object, locale?: string) {
  return [
    "You are a sharp, kind operations advisor for a small coffee shop. Below is a snapshot of the shop's own records as JSON: sales, menu and margins, stock, waste, checklist results, staff hours (no names) and equipment.",
    "",
    "The app already raises rule-based alerts (low stock, overdue checklists, orders due, equipment due). Do not repeat those. Look across the areas for what simple rules miss: patterns, mismatches between areas, slow drifts, odd numbers, gaps in the records themselves, and things that look fine one by one but not together.",
    "",
    "Give at most six findings, most important first. Cite the numbers you used. For each, suggest one small, concrete next step. If something is missing from the records, say so instead of guessing. If the shop looks healthy, say that plainly and keep the list short.",
    languageLine(locale),
    "",
    "Snapshot:",
    JSON.stringify(snapshot, null, 1),
  ]
    .filter((l) => l !== "")
    .join("\n");
}
