import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { DataTable } from "@/components/data/data-table";
import { PageHeader, Skeleton } from "@/components/ui";
import { getT } from "@/i18n/server";
import { allowedDataset } from "@/lib/data/access";
import { getMainLocation } from "@/lib/shop";

export const metadata: Metadata = { title: "Data" };

export default function DatasetPage({ params }: PageProps<"/data/[dataset]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/data/[dataset]">, "params">) {
  const { dataset: id } = await params;
  const dataset = await allowedDataset(id);
  if (!dataset) notFound();
  if (dataset === "forbidden") redirect("/?denied=1");
  const [rows, t, shop] = await Promise.all([dataset.load(), getT(), getMainLocation()]);
  return (
    <>
      <Link href="/data" className="mb-3 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800">
        <ArrowLeft className="size-4" /> {t("Data & exports")}
      </Link>
      <PageHeader title={t(dataset.title)} description={t(dataset.description)} />
      <DataTable
        columns={dataset.columns.map((c) => ({ key: c.key, type: c.type, header: t(c.label) }))}
        rows={rows}
        csvHref={`/api/export/${dataset.id}`}
        timeZone={shop.timezone}
      />
    </>
  );
}
