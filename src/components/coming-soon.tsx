import { Tr } from "@/components/tr";
import { Check } from "lucide-react";
import { Badge, Card, PageHeader } from "@/components/ui";

export type PlannedModule = {
  name: string;
  phase: "MVP" | "Phase 2" | "Phase 3";
  features: string[];
};

/** Placeholder for a section that's specced but not built yet. */
export function ComingSoon({
  title,
  description,
  modules,
}: {
  title: string;
  description: string;
  modules: PlannedModule[];
}) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="grid gap-4 md:grid-cols-2">
        {modules.map((m) => (
          <Card key={m.name} className="p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-semibold text-stone-900">{m.name}</h2>
              <Badge tone={m.phase === "MVP" ? "brand" : "neutral"}>{m.phase}</Badge>
            </div>
            <ul className="space-y-1.5 text-sm text-stone-600">
              {m.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-stone-300" />
                  {f}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-sm text-stone-500"><Tr text={"This section isn't built yet. The list above is the planned scope from the product spec."} /></p>
    </>
  );
}
