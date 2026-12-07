import { redirect } from "next/navigation";
import { getFeatures } from "@/lib/feature-settings";

export default async function StockPage() {
  const { on } = await getFeatures();
  redirect(on.inventory ? "/stock/inventory" : "/stock/items");
}
