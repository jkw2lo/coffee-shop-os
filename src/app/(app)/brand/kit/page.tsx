import type { Metadata } from "next";
import { KitEditor } from "@/components/brand/kit-editor";
import { getBrandKit } from "@/lib/brand/queries";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Brand kit" };

export default async function BrandKitPage() {
  const user = await requireCapability("manageBrand");
  const { kit, saved } = await getBrandKit();
  return <KitEditor initial={kit} saved={saved} owner={user.name} />;
}
