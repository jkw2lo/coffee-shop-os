import { getT } from "@/i18n/server";
import { SectionLayout } from "@/components/section-layout";
import { getFeatures } from "@/lib/feature-settings";
import { pathAllowed } from "@/core/features";

export default async function StockLayout({ children }: LayoutProps<"/stock">) {
  const t = await getT();
  const { on } = await getFeatures();
  return (
    <SectionLayout
      title={t("Stock")}
      help="stock"
      description={t("What you have, what you need, who you buy it from, and what it costs.")}
      tabs={[
        { href: "/stock/inventory", label: "Inventory" },
        { href: "/stock/orders", label: "Orders" },
        { href: "/stock/waste", label: "Waste" },
        { href: "/stock/items", label: "Items" },
        { href: "/stock/vendors", label: "Vendors" },
      ].filter((t) => pathAllowed(t.href, on))}
    >
      {children}
    </SectionLayout>
  );
}
