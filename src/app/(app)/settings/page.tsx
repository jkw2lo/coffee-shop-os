import type { Metadata } from "next";
import { ShopForm } from "@/components/settings/shop-form";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Shop settings" };

export default async function ShopSettingsPage() {
  const loc = await getMainLocation();
  return <ShopForm name={loc.name} timezone={loc.timezone} currency={loc.currency} />;
}
