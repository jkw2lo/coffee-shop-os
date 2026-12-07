import { AppShell } from "@/components/shell/app-shell";
import { getLocations } from "@/lib/shop";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const locations = await getLocations();
  return <AppShell locationName={locations[0].name}>{children}</AppShell>;
}
