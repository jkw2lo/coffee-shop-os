import { cacheLife, cacheTag } from "next/cache";
import type { RecipeCost } from "@/core/costing";
import { ITEMS_TAG, RECIPES_TAG, UNITS_TAG, VENDORS_TAG } from "@/lib/tags";
import { computeAllRecipeCosts } from "./cost-data";

/** Every recipe's cost, cached until recipes, items, prices or units change. */
export async function getAllRecipeCosts(): Promise<Record<string, RecipeCost>> {
  "use cache";
  cacheLife("max");
  cacheTag(RECIPES_TAG, ITEMS_TAG, VENDORS_TAG, UNITS_TAG);
  return computeAllRecipeCosts();
}

export async function getRecipeCost(id: string): Promise<RecipeCost | null> {
  return (await getAllRecipeCosts())[id] ?? null;
}
