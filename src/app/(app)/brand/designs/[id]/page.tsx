import { Tr } from "@/components/tr";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DesignEditor } from "@/components/brand/design-editor";
import { getMascotSettings } from "@/lib/mascot-data";
import { Skeleton } from "@/components/ui";
import { getBrandKit, getDesign, getMenuSource } from "@/lib/brand/queries";
import { getBoardSources } from "@/lib/menus/queries";
import { getMainLocation } from "@/lib/shop";
import { nowMs, shopDate } from "@/core/timeclock/hours";
import { connection } from "next/server";
import { requireCapability } from "@/lib/session";

export const metadata: Metadata = { title: "Design" };

export default function DesignPage({ params }: PageProps<"/brand/designs/[id]">) {
  return (
    <>
      <Link href="/brand" className="mb-3 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
        <ArrowLeft className="size-4" />{" "}<Tr text={"Studio"} /></Link>
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Skeleton className="h-[480px]" />
            <Skeleton className="h-[480px]" />
          </div>
        }
      >
        <DesignLoader params={params} />
      </Suspense>
    </>
  );
}

async function DesignLoader({ params }: Pick<PageProps<"/brand/designs/[id]">, "params">) {
  await requireCapability("manageBrand");
  const [{ id }, { kit }] = await Promise.all([params, getBrandKit()]);
  await connection();
  const shop = await getMainLocation();
  const [design, menu, board, mascot] = await Promise.all([getDesign(id, kit), getMenuSource(), getBoardSources(shopDate(nowMs(), shop.timezone)), getMascotSettings()]);
  if (!design) notFound();
  return (
    <DesignEditor
      key={design.id}
      id={design.id}
      kind={design.kind}
      initialName={design.name}
      initialData={design.data}
      kit={kit}
      menu={menu}
      boardSources={board.sources}
      boardMenus={board.menus}
      mascot={mascot.enabled ? mascot : null}
    />
  );
}
