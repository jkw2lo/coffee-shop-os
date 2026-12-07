import { AlertTriangle, BellRing, CheckCircle2, ChevronRight, Circle } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Card, cn } from "@/components/ui";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/session";
import { getTodayAttention, type AttentionItem } from "@/lib/today";

const TONE: Record<AttentionItem["tone"], string> = {
  red: "text-red-600",
  amber: "text-amber-600",
  blue: "text-sky-600",
  neutral: "text-stone-400",
};

/** One list of everything that needs someone today, each linking to where to act. */
export async function TodayAttention() {
  await connection();
  const [user, t] = await Promise.all([getCurrentUser(), getT()]);
  const items = await getTodayAttention(user);

  if (items.length === 0) {
    return (
      <Card className="mb-8 flex items-center gap-3 p-4">
        <CheckCircle2 className="size-6 shrink-0 text-emerald-600" />
        <div>
          <p className="font-semibold text-stone-900">{t("All clear")}</p>
          <p className="text-sm text-stone-500">{t("Nothing needs attention right now.")}</p>
        </div>
      </Card>
    );
  }

  return (
    <section className="mb-8">
      <h2 className="mb-3 font-semibold text-stone-900">
        {t(items.length === 1 ? "{n} thing needs attention" : "{n} things need attention", { n: items.length })}
      </h2>
      <Card className="grid divide-y divide-stone-100 sm:grid-cols-2 sm:divide-y-0">
        {items.map((i) => {
          const Icon = i.tone === "red" ? AlertTriangle : i.tone === "blue" ? BellRing : Circle;
          return (
            <Link
              key={i.id}
              href={i.href}
              className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-stone-50 sm:border-b sm:border-stone-100"
            >
              <Icon className={cn("size-4 shrink-0", TONE[i.tone], i.tone === "amber" || i.tone === "neutral" ? "fill-current" : "")} />
              <span className="min-w-0 flex-1 font-medium text-stone-800">{t(i.n === 1 ? i.one : i.many, { n: i.n })}</span>
              <ChevronRight className="size-4 shrink-0 text-stone-300" />
            </Link>
          );
        })}
      </Card>
    </section>
  );
}
