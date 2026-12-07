import type { RecipeType } from "@/db/schema";
import type { RecipeListEntry } from "./types";

const TYPE_ORDER: Record<RecipeType, number> = { drink: 0, food: 1, batch: 2 };

/** Published recipes in the order bar mode shows and swipes through them. */
export function barOrder(list: RecipeListEntry[]): RecipeListEntry[] {
  return list
    .filter((r) => r.status === "active")
    .sort(
      (a, b) =>
        TYPE_ORDER[a.type] - TYPE_ORDER[b.type] ||
        (a.category || "~").localeCompare(b.category || "~") ||
        a.name.localeCompare(b.name),
    );
}
