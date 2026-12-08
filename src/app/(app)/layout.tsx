import { AppShell } from "@/components/shell/app-shell";
import { getLocations } from "@/lib/shop";
import { DemoBar } from "@/components/demo-bar";
import { DEMO } from "@/lib/demo";
import { CurrencySync } from "@/components/currency-sync";
import { setCurrency } from "@/core/currency";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const locations = await getLocations();
  setCurrency(locations[0].currency);
  return (
    <>
      <CurrencySync currency={locations[0].currency} />
      {DEMO && <DemoBar />}
      <AppShell locationName={locations[0].name}>{children}</AppShell>
    </>
  );
}
