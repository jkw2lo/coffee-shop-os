import type { Metadata } from "next";
import { LogoSet } from "@/components/brand/logo-set";
import { getBrandKit } from "@/lib/brand/queries";

export const metadata: Metadata = { title: "Logo & guide" };

export default async function LogoGuidePage() {
  const { kit } = await getBrandKit();
  return <LogoSet kit={kit} />;
}
