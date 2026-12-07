import type {
  ItemCategory,
  RecipeStatus,
  RecipeType,
} from "@/db/schema";

/** Serializable shapes passed from server to client components. */

export type ItemOption = {
  id: string;
  name: string;
  category: ItemCategory;
  unit: string;
  allergens: string[];
};

export type RecipeOption = {
  id: string;
  name: string;
  type: RecipeType;
  yieldUnit: string | null;
};

export type RecipeListEntry = {
  id: string;
  name: string;
  type: RecipeType;
  category: string;
  description: string;
  status: RecipeStatus;
  variants: string[];
  allergens: string[];
  updatedAt: number;
};

export type RecipeDetailComponent = {
  id: string;
  kind: "item" | "recipe";
  refId: string;
  name: string;
  category: ItemCategory | "recipe";
  unit: string;
  note: string;
  /** variantId → quantity; a missing key means this size doesn't use it. */
  amounts: Record<string, number>;
};

export type RecipeDetail = {
  id: string;
  name: string;
  type: RecipeType;
  category: string;
  description: string;
  yieldQty: number | null;
  yieldUnit: string | null;
  prepMinutes: number | null;
  notes: string;
  status: RecipeStatus;
  version: number;
  updatedAt: number;
  variants: { id: string; name: string; price: number | null }[];
  components: RecipeDetailComponent[];
  steps: { id: string; text: string; photo: string | null }[];
  allergens: string[];
  usedIn: { id: string; name: string }[];
  history: {
    id: string;
    version: number;
    changeNote: string;
    changedBy: string;
    createdAt: number;
  }[];
};
