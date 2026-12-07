"use client";

import { AlertTriangle, Check, Download, FileSpreadsheet, Upload } from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import { Badge, Button, Card, LinkButton, cn } from "@/components/ui";
import { RECIPE_TYPE_LABELS } from "@/lib/recipes/constants";
import {
  IMPORT_COLUMNS,
  parseRecipeCsv,
  planRecipeImport,
  TEMPLATE_CSV,
  type ImportIssue,
} from "@/lib/setup/recipe-import";
import { importRecipeSpreadsheet } from "@/lib/setup/starter-actions";

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "recipes-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function Issues({ title, issues, tone }: { title: string; issues: ImportIssue[]; tone: "red" | "amber" }) {
  if (!issues.length) return null;
  return (
    <div
      className={cn(
        "rounded-lg px-4 py-3 text-sm ring-1",
        tone === "red" ? "bg-red-50 text-red-900 ring-red-200" : "bg-amber-50 text-amber-900 ring-amber-200",
      )}
    >
      <p className="mb-1 flex items-center gap-2 font-semibold">
        <AlertTriangle className="size-4" /> {title}
      </p>
      <ul className="space-y-0.5">
        {issues.slice(0, 12).map((i, k) => (
          <li key={k}>
            Row {i.row}: {i.message}
          </li>
        ))}
        {issues.length > 12 && <li>…and {issues.length - 12} more</li>}
      </ul>
    </div>
  );
}

export function RecipeImporter({ recipeNames, itemNames }: { recipeNames: string[]; itemNames: string[] }) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [serverIssues, setServerIssues] = useState<ImportIssue[]>([]);
  const [done, setDone] = useState<{ recipes: number; items: number; skipped: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => (text.trim() ? parseRecipeCsv(text) : null), [text]);
  const plan = useMemo(
    () => (parsed ? planRecipeImport(parsed, recipeNames, itemNames) : null),
    [parsed, recipeNames, itemNames],
  );
  const subs = new Set(plan?.subRecipes.map((s) => s.toLowerCase()));

  async function readFile(f: File) {
    setError(null);
    setServerIssues([]);
    if (!/\.(csv|txt)$/i.test(f.name)) {
      setError("Save the sheet as CSV first (File → Download → CSV, or Save As → CSV), then pick that file.");
      return;
    }
    setFileName(f.name);
    setText(await f.text());
  }

  if (done) {
    return (
      <Card className="p-6 text-center">
        <span className="mx-auto mb-3 flex size-10 items-center justify-center rounded-full bg-emerald-600 text-white">
          <Check className="size-5" />
        </span>
        <p className="font-semibold text-stone-900">
          Imported {done.recipes} recipe{done.recipes === 1 ? "" : "s"}
          {done.items > 0 && ` and ${done.items} new ingredient${done.items === 1 ? "" : "s"}`}
        </p>
        {done.skipped.length > 0 && (
          <p className="mt-1 text-sm text-stone-500">Left alone because you already had them: {done.skipped.join(", ")}.</p>
        )}
        <p className="mt-2 text-sm text-stone-600">
          Open each recipe to add steps and photos. For batches like syrups, set how much one batch makes so
          the drinks that use it can be costed.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <LinkButton href="/recipes">See recipes</LinkButton>
          <LinkButton href="/start" variant="primary">
            Back to setup
          </LinkButton>
        </div>
      </Card>
    );
  }

  const blocking = plan?.errors ?? [];
  return (
    <div className="space-y-6">
      <Card className="p-5">
        <h2 className="font-semibold text-stone-900">1. Put your recipes in this layout</h2>
        <p className="mt-1 text-sm text-stone-600">
          One row per ingredient, per size. Leave the recipe name blank to keep adding to the recipe above.
          An ingredient can be another recipe in the file, like a syrup.
        </p>
        <div className="mt-3 overflow-x-auto rounded-lg ring-1 ring-stone-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-500">
              <tr>
                {IMPORT_COLUMNS.map((c) => (
                  <th key={c} className="px-2 py-1.5 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-700">
              {TEMPLATE_CSV.split("\n")
                .slice(1, 5)
                .map((line) => (
                  <tr key={line}>
                    {line.split(",").map((c, i) => (
                      <td key={i} className="px-2 py-1">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-stone-500">
          Type, Category, Size and Price are optional. Recipe, Ingredient and Amount are required.
        </p>
        <Button className="mt-3" size="sm" onClick={downloadTemplate}>
          <Download className="size-4" /> Download the template
        </Button>
      </Card>

      <Card className="p-5">
        <h2 className="font-semibold text-stone-900">2. Upload it as CSV</h2>
        <p className="mt-1 text-sm text-stone-600">
          From Excel, Numbers or Google Sheets, save or download the sheet as CSV. Or paste the rows below.
        </p>
        <div
          className="mt-3 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 p-6 text-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f) void readFile(f);
          }}
        >
          <FileSpreadsheet className="size-8 text-stone-400" />
          <p className="text-sm text-stone-600">{fileName ?? "Drop a CSV file here"}</p>
          <Button size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> Choose file
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv,.txt"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void readFile(f);
              e.target.value = "";
            }}
          />
        </div>
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-medium text-stone-600">Or paste rows</summary>
          <textarea
            aria-label="Recipe rows"
            className="mt-2 h-40 w-full rounded-lg p-3 font-mono text-xs ring-1 ring-stone-300 focus:ring-2 focus:ring-brand-600 focus:outline-none"
            placeholder={TEMPLATE_CSV}
            value={text}
            onChange={(e) => {
              setFileName(null);
              setServerIssues([]);
              setText(e.target.value);
            }}
          />
        </details>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </Card>

      {parsed && plan && (
        <Card className="p-5">
          <h2 className="font-semibold text-stone-900">3. Check and import</h2>
          <div className="mt-3 space-y-3">
            <Issues title="Fix these before importing" issues={[...blocking, ...serverIssues]} tone="red" />
            <Issues title="Worth a look" issues={parsed.warnings} tone="amber" />
          </div>
          {parsed.recipes.length > 0 && (
            <ul className="mt-4 divide-y divide-stone-100 rounded-lg ring-1 ring-stone-200">
              {parsed.recipes.map((r) => {
                const skipped = plan.skipped.includes(r.name);
                return (
                  <li key={r.name} className={cn("px-3 py-2.5 text-sm", skipped && "bg-stone-50 text-stone-400")}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-stone-900">{r.name}</span>
                      <Badge>{RECIPE_TYPE_LABELS[r.type]}</Badge>
                      {r.category && <span className="text-stone-500">{r.category}</span>}
                      {skipped && <Badge tone="amber">Already have it, skipping</Badge>}
                    </div>
                    <p className="mt-0.5 text-stone-500">
                      {r.sizes.map((s) => `${s.name}${s.price != null ? ` $${s.price.toFixed(2)}` : ""}`).join(" · ")}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {r.lines
                        .map((l) => `${l.ingredient}${subs.has(l.ingredient.toLowerCase()) ? " (recipe)" : ""}`)
                        .join(", ")}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
          {plan.newItems.length > 0 && (
            <p className="mt-3 text-sm text-stone-600">
              <span className="font-medium text-stone-900">
                {plan.newItems.length} new ingredient{plan.newItems.length === 1 ? "" : "s"}
              </span>{" "}
              will be added to Items: {plan.newItems.map((i) => `${i.name} (${i.unit})`).join(", ")}.
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
            <Button
              variant="primary"
              disabled={pending || blocking.length > 0 || plan.create.length === 0}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  setServerIssues([]);
                  const res = await importRecipeSpreadsheet(text);
                  if (res.ok) setDone(res.data);
                  else {
                    setError(res.error);
                    setServerIssues(res.issues ?? []);
                  }
                })
              }
            >
              {pending
                ? "Importing…"
                : `Import ${plan.create.length} recipe${plan.create.length === 1 ? "" : "s"}`}
            </Button>
          </div>
          {error && <p className="mt-2 text-right text-sm text-red-600">{error}</p>}
        </Card>
      )}
    </div>
  );
}
