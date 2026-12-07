import type { Metadata } from "next";
import { FileLibrary } from "@/components/brand/file-library";
import { getBrandFiles, getBrandKit } from "@/lib/brand/queries";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Brand files" };

export default async function BrandFilesPage() {
  await requireCapability("manageBrand");
  const [files, { kit }] = await Promise.all([getBrandFiles(), getBrandKit()]);
  return <FileLibrary files={files} currentLogo={kit.logo.source === "upload" ? kit.logo.file : null} />;
}
