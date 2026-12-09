import { Archive, BookOpen, ClipboardList, Download, FileText, Table2, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { InfoTip } from "@/components/info-tip";
import { Card, PageHeader } from "@/components/ui";
import { getT } from "@/i18n/server";
import { allowedDatasets } from "@/lib/data/access";
import { DATA_GROUPS } from "@/lib/data/datasets";
import { shopToday } from "@/core/data/dates";
import { getMainLocation } from "@/lib/shop";
import { AutoBackupToggle } from "@/components/data/auto-backup";
import { getAutoBackup } from "@/lib/data/backup-log";

export const metadata: Metadata = { title: "Data & exports" };

export default async function DataPage() {
  await connection();
  const [{ datasets, can, features }, t, shop] = await Promise.all([allowedDatasets(), getT(), getMainLocation()]);
  // The automatic weekly backup is the offline edition's: there the shop lives on one device.
  const autoBackup = process.env.SHOP_OS_EDITION === "offline" && can?.manageSettings ? await getAutoBackup() : null;
  const today = shopToday(shop.timezone);
  const monthAgo = shopToday(shop.timezone, -30);
  const prints = [
    can?.viewRecipes && {
      href: "/print/recipes",
      icon: BookOpen,
      title: t("Recipe binder"),
      body: t("Every active recipe with sizes, amounts, steps and allergens, one per page."),
    },
    can?.viewPlaybook &&
      features?.on.procedures && {
        href: "/print/procedures",
        icon: FileText,
        title: t("Procedures binder"),
        body: t("Every active procedure with its steps and notes."),
      },
  ].filter(Boolean) as { href: string; icon: typeof BookOpen; title: string; body: string }[];
  const showLogs = (can?.editPlaybook || can?.viewReports) && features?.on.checklists;

  return (
    <>
      <PageHeader
        title={t("Data & exports")}
        info={<InfoTip id="data" />}
        description={t("The data behind every screen. View it as a table, download it as a spreadsheet, or print it.")}
      />

      {(prints.length > 0 || showLogs) && (
        <section className="mb-10">
          <h2 className="mb-3 font-semibold text-stone-900">{t("Print")}</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {prints.map((p) => (
              <Link
                key={p.href}
                href={p.href}
                target="_blank"
                className="flex gap-3 rounded-xl bg-white p-4 ring-1 ring-stone-200 hover:ring-brand-300"
              >
                <p.icon className="size-6 shrink-0 text-brand-700" />
                <span>
                  <span className="block font-medium text-stone-900">{p.title}</span>
                  <span className="block text-sm text-stone-500">{p.body}</span>
                </span>
              </Link>
            ))}
            {showLogs && (
              <form action="/print/logs" target="_blank" className="flex gap-3 rounded-xl bg-white p-4 ring-1 ring-stone-200">
                <ClipboardList className="size-6 shrink-0 text-brand-700" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-stone-900">{t("Food safety log")}</p>
                  <p className="text-sm text-stone-500">{t("Checklists, temperatures and corrective actions, for the health inspector.")}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <input type="date" name="from" defaultValue={monthAgo} aria-label={t("From")} className="rounded-md px-2 py-1 ring-1 ring-stone-300" />
                    <span className="text-stone-400">–</span>
                    <input type="date" name="to" defaultValue={today} aria-label={t("To")} className="rounded-md px-2 py-1 ring-1 ring-stone-300" />
                    <button type="submit" className="rounded-md bg-stone-900 px-3 py-1 font-medium text-white">
                      {t("Open")}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </section>
      )}

      {DATA_GROUPS.map((group) => {
        const list = datasets.filter((d) => d.group === group);
        if (list.length === 0) return null;
        return (
          <section key={group} className="mb-8">
            <h2 className="mb-3 font-semibold text-stone-900">{t(group)}</h2>
            <Card className="divide-y divide-stone-100">
              {list.map((d) => (
                <div key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <Table2 className="size-5 shrink-0 text-stone-400" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/data/${d.id}`} className="font-medium text-stone-900 hover:text-brand-800">
                      {t(d.title)}
                    </Link>
                    <p className="text-sm text-stone-500">{t(d.description)}</p>
                  </div>
                  <Link href={`/data/${d.id}`} className="rounded-lg px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50">
                    {t("View")}
                  </Link>
                  <a
                    href={`/api/export/${d.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50"
                  >
                    <Download className="size-4" /> CSV
                  </a>
                </div>
              ))}
            </Card>
          </section>
        );
      })}

      {can?.manageSettings && (
        <section className="mb-8">
          <h2 className="mb-3 font-semibold text-stone-900">{t("Backup")}</h2>
          <Card className="flex flex-wrap items-center gap-4 p-4">
            <Archive className="size-6 text-brand-700" />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-stone-900">{t("Download everything")}</p>
              <p className="text-sm text-stone-500">
                {t("A zip with a spreadsheet for every table above, your photos, and a shop file that can move the whole shop to another device or to the offline edition. Passwords and PINs aren't included.")}
              </p>
            </div>
            <a
              href="/api/backup"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-800 px-4 text-sm font-medium text-white shadow-sm hover:bg-brand-900"
            >
              <Download className="size-4" /> {t("Download backup")}
            </a>
            <Link
              href="/data/restore"
              className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50"
            >
              <Upload className="size-4" /> {t("Restore")}
            </Link>
            {autoBackup !== null && <AutoBackupToggle on={autoBackup} />}
          </Card>
        </section>
      )}

      {process.env.SHOP_OS_EDITION === "offline" && (
        <p className="text-sm text-stone-500">
          {t("Something not working?")}{" "}
          <a href="/problem-report" className="font-medium text-brand-700 underline underline-offset-2">
            {t("Send a problem report")}
          </a>
        </p>
      )}
    </>
  );
}
