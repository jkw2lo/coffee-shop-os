import { ALLERGENS } from "./constants";

/** Minimal edge info: which items and sub-recipes each recipe uses. */
export type RecipeEdges = Map<
  string,
  { itemIds: string[]; subRecipeIds: string[] }
>;

/**
 * Rolls allergens up from items through any depth of sub-recipes, so a
 * vanilla latte inherits Dairy from milk via its espresso and syrup chain.
 */
export function rollUpAllergens(
  recipeId: string,
  edges: RecipeEdges,
  itemAllergens: Map<string, string[]>,
  memo = new Map<string, Set<string>>(),
  visiting = new Set<string>(),
): Set<string> {
  const cached = memo.get(recipeId);
  if (cached) return cached;
  if (visiting.has(recipeId)) return new Set(); // cycle guard
  visiting.add(recipeId);

  const out = new Set<string>();
  const e = edges.get(recipeId);
  if (e) {
    for (const itemId of e.itemIds) {
      for (const a of itemAllergens.get(itemId) ?? []) out.add(a);
    }
    for (const sub of e.subRecipeIds) {
      for (const a of rollUpAllergens(sub, edges, itemAllergens, memo, visiting)) {
        out.add(a);
      }
    }
  }
  visiting.delete(recipeId);
  memo.set(recipeId, out);
  return out;
}

export function sortAllergens(set: Iterable<string>): string[] {
  const order = new Map<string, number>(ALLERGENS.map((a, i) => [a, i]));
  return [...set].sort(
    (a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99) || a.localeCompare(b),
  );
}

/**
 * True if using `candidateSubId` inside `recipeId` would create a loop,
 * i.e. the candidate already (directly or indirectly) uses `recipeId`.
 */
export function wouldCreateCycle(
  recipeId: string,
  candidateSubId: string,
  edges: RecipeEdges,
): boolean {
  if (recipeId === candidateSubId) return true;
  const stack = [candidateSubId];
  const seen = new Set<string>();
  while (stack.length) {
    const cur = stack.pop()!;
    if (cur === recipeId) return true;
    if (seen.has(cur)) continue;
    seen.add(cur);
    for (const next of edges.get(cur)?.subRecipeIds ?? []) stack.push(next);
  }
  return false;
}
