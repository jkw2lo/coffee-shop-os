import { z } from "zod";
import { ITEM_CATEGORIES, WEEKDAYS } from "@/db/schema";
import { ALLERGENS } from "@/core/recipes/constants";

const trimmed = (max: number) => z.string().trim().max(max);

export const itemFormSchema = z.object({
  id: z.uuid().optional(),
  name: trimmed(120).min(1, "Give the item a name"),
  category: z.enum(ITEM_CATEGORIES),
  unit: trimmed(30).min(1, "Add a unit"),
  allergens: z.array(z.enum(ALLERGENS)).max(ALLERGENS.length),
  notes: trimmed(2000),
  costExempt: z.boolean(),
});
export type ItemFormInput = z.infer<typeof itemFormSchema>;

export const vendorFormSchema = z.object({
  id: z.uuid().optional(),
  name: trimmed(120).min(1, "Give the vendor a name"),
  repName: trimmed(120),
  phone: trimmed(40),
  email: z.union([z.literal(""), z.email("That email doesn't look right").max(200)]),
  accountNumber: trimmed(60),
  website: z.union([z.literal(""), z.url("Use a full link, e.g. https://…").max(500)]),
  orderDays: z.array(z.enum(WEEKDAYS)).max(7),
  cutoffTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 14:00")
    .nullable(),
  deliveryDays: z.array(z.enum(WEEKDAYS)).max(7),
  minimumOrder: z.number().nonnegative().finite().nullable(),
  paymentTerms: trimmed(120),
  notes: trimmed(4000),
});
export type VendorFormInput = z.infer<typeof vendorFormSchema>;

export const vendorItemFormSchema = z.object({
  id: z.uuid().optional(),
  itemId: z.uuid(),
  vendorId: z.uuid("Pick a vendor"),
  sku: trimmed(60),
  packCount: z.number().positive("Pack count must be more than zero").finite(),
  innerSize: z.number().positive("Size must be more than zero").finite(),
  innerUnit: trimmed(30).min(1, "Add a unit"),
  packPrice: z.number().nonnegative("Price can't be negative").finite(),
  preferred: z.boolean(),
});
export type VendorItemFormInput = z.infer<typeof vendorItemFormSchema>;

export const customUnitFormSchema = z.object({
  name: trimmed(30).min(1, "Name the unit").regex(/^[a-z][a-z ]*$/i, "Letters only"),
  quantity: z.number().positive().finite(),
  unit: trimmed(30).min(1),
});
export type CustomUnitFormInput = z.infer<typeof customUnitFormSchema>;
