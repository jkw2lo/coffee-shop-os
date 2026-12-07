import { SectionLayout } from "@/components/section-layout";

export default function StockLayout({ children }: LayoutProps<"/stock">) {
  return (
    <SectionLayout
      title="Stock"
      description="What you have, what you need, who you buy it from, and what it costs."
      tabs={[
        { href: "/stock/inventory", label: "Inventory" },
        { href: "/stock/orders", label: "Orders" },
        { href: "/stock/waste", label: "Waste" },
        { href: "/stock/items", label: "Items" },
        { href: "/stock/vendors", label: "Vendors" },
      ]}
    >
      {children}
    </SectionLayout>
  );
}
