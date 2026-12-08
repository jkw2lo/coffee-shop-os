import type { ItemCategory, Weekday } from "@/db/schema";

export type PackInfo = {
  id: string;
  vendorId: string;
  vendorName: string;
  sku: string;
  packCount: number;
  innerSize: number;
  innerUnit: string;
  baseQty: number;
  packPrice: number;
  preferred: boolean;
  updatedAt: number;
};

export type ItemListEntry = {
  id: string;
  name: string;
  category: ItemCategory;
  unit: string;
  allergens: string[];
  archived: boolean;
  costExempt: boolean;
  /** The pack that sets the item's cost (preferred, else cheapest). */
  costPack: PackInfo | null;
  vendorCount: number;
  usedInCount: number;
};

export type ItemDetail = {
  id: string;
  name: string;
  category: ItemCategory;
  unit: string;
  allergens: string[];
  notes: string;
  costExempt: boolean;
  archived: boolean;
  packs: (PackInfo & {
    history: { price: number; recordedAt: number }[];
  })[];
  usedIn: { id: string; name: string }[];
};

export type VendorFields = {
  name: string;
  repName: string;
  phone: string;
  email: string;
  accountNumber: string;
  website: string;
  orderDays: Weekday[];
  cutoffTime: string | null;
  deliveryDays: Weekday[];
  minimumOrder: number | null;
  paymentTerms: string;
  notes: string;
};

export type VendorListEntry = VendorFields & {
  id: string;
  archived: boolean;
  itemCount: number;
};

export type VendorDetail = VendorFields & {
  id: string;
  archived: boolean;
  items: (PackInfo & { itemId: string; itemName: string; itemUnit: string })[];
};

export type VendorOption = { id: string; name: string };

export type CustomUnitRow = { id: string; name: string; quantity: number; unit: string };
