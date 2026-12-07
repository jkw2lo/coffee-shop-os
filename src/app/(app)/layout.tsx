import { AppShell } from "@/components/shell/app-shell";
import { getLocations } from "@/lib/shop";
import { DemoBar } from "@/components/demo-bar";
import { DEMO } from "@/lib/demo";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const locations = await getLocations();
  return (
    <>
      {DEMO && <DemoBar />}
      <AppShell locationName={locations[0].name}>{children}</AppShell>
    </>
  );
}
