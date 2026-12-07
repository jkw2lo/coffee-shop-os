import type { ItemCategory, WasteReason } from "@/db/schema";
import type { StockStatus } from "./levels";

export type CostPack = {
  vendorItemId: string;
  vendorId: string;
  vendorName: string;
  sku: string;
  description: string;
  baseQty: number;
  packPrice: number;
  innerSize: number;
  innerUnit: string;
  packCount: number;
};

export type StockRow = {
  itemId: string;
  name: string;
  category: ItemCategory;
  unit: string;
  tracked: boolean;
  storageAreaId: string | null;
  storageAreaName: string | null;
  shelfOrder: number;
  countUnit: string;
  countFactor: number;
  /** In count units. */
  parLevel: number | null;
  /** Estimated on-hand in base units, null if never counted. */
  onHandBase: number | null;
  /** Used by sales since the last count (base units), from imported sales. */
  usedSinceCount: number;
  countedAt: number | null;
  status: StockStatus;
  costPack: CostPack | null;
  /** All packs this item can be ordered in, for count-unit choices. */
  packs: CostPack[];
};

export type StorageAreaRow = { id: string; name: string; sortOrder: number };

export type CountSummary = {
  id: string;
  date: string;
  startedAt: number;
  completedAt: number | null;
  completedBy: string;
  lineCount: number;
};

export type CountLine = {
  itemId: string;
  quantity: number;
  countedBy: string;
  countedAt: number;
};

export type CountDetail = {
  id: string;
  date: string;
  completedAt: number | null;
  completedBy: string;
  lines: Record<string, CountLine>;
  /** Each item's quantity at its previous finished count, in base units. */
  previous: Record<string, { baseQty: number; date: string }>;
  sheet: StockRow[];
  areas: StorageAreaRow[];
};

export type WasteRow = {
  id: string;
  date: string;
  name: string;
  quantity: number;
  unit: string;
  reason: WasteReason;
  value: number | null;
  note: string;
  recordedBy: string;
  createdAt: number;
  itemId: string | null;
  recipeId: string | null;
};
