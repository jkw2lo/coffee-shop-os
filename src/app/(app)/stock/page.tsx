import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Stock" };

export default function StockPage() {
  return (
    <ComingSoon
      title="Stock"
      description="What you have, what you need, and who you buy it from."
      modules={[
        {
          name: "Inventory",
          phase: "MVP",
          features: [
            "Item catalog with units and pack-size conversions",
            "Par levels and shelf-ordered count sheets",
            "Waste log with reasons and $ value",
            "Low-stock alerts with days remaining",
          ],
        },
        {
          name: "Ordering & receiving",
          phase: "MVP",
          features: [
            "Order calendar with vendor cutoffs and reminders",
            "Suggested orders from par, on-hand and usage",
            "Send POs by email or text; receive against the PO",
            "Invoice photo capture with price-change alerts (Phase 2)",
          ],
        },
        {
          name: "Vendors & contacts",
          phase: "MVP",
          features: [
            "Vendor directory: reps, account numbers, terms, delivery days",
            "Vendor catalogs with price history",
            "Service contacts linked to equipment",
          ],
        },
        {
          name: "Packaging & labels",
          phase: "Phase 2",
          features: [
            "Cups, lids, sleeves and bags tracked as inventory",
            "Grab-and-go labels with allergens and use-by dates",
            "Custom print projects from artwork to delivery",
          ],
        },
      ]}
    />
  );
}
