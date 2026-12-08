"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { InfoTip } from "@/components/info-tip";
import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button, Card, cn, inputClass } from "@/components/ui";
import { deleteCustomUnit, saveCustomUnit } from "@/lib/stock/actions";
import type { CustomUnitRow } from "@/core/stock/types";

const BASE_UNITS = ["ml", "g", "each", "fl oz", "oz"];

export function CustomUnitsCard({
  units,
  canEdit,
}: {
  units: CustomUnitRow[];
  canEdit: boolean;
}) {
  const t = useT();
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("ml");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function add() {
    setError(null);
    const q = Number(quantity);
    if (!name.trim() || !Number.isFinite(q) || q <= 0) {
      setError("Enter a name and an amount, e.g. pump = 7.5 ml.");
      return;
    }
    startTransition(async () => {
      const res = await saveCustomUnit({ name, quantity: q, unit });
      if (res.ok) {
        setName("");
        setQuantity("");
      } else setError(res.error);
    });
  }

  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Recipe units"} />{" "}<InfoTip id="stock.units" /></h2>
      <p className="mb-4 text-sm text-stone-500"><Tr text={"Units your recipes use that aren't standard measures. Costing uses these to turn \"2 pumps\" into millilitres."} /></p>
      {units.length > 0 ? (
        <ul className="mb-4 divide-y divide-stone-100 rounded-lg ring-1 ring-stone-200">
          {units.map((u) => (
            <li key={u.id} className="flex items-center justify-between px-3 py-2 text-sm">
              <span>
                <span className="font-medium text-stone-900">1 {u.name}</span>
                <span className="text-stone-500">
                  {" "}
                  = {u.quantity} {u.unit}
                </span>
              </span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => startTransition(async () => void (await deleteCustomUnit(u.id)))}
                  aria-label={t("Remove {name}", { name: u.name })}
                  className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-4 text-sm text-stone-400"><Tr text={"No custom units yet."} /></p>
      )}
      {canEdit && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-stone-500">1</span>
          <input
            aria-label={t("Unit name")}
            className={cn(inputClass, "w-28!")}
            placeholder={t("pump")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <span className="text-stone-500">=</span>
          <input
            aria-label={t("Amount")}
            className={cn(inputClass, "w-20!")}
            inputMode="decimal"
            placeholder="7.5"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          <select
            aria-label={t("Measured in")}
            className={cn(inputClass, "w-24!")}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          >
            {BASE_UNITS.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
          <Button size="md" onClick={add} disabled={pending}><Tr text={"Add unit"} /></Button>
          {error && <p className="w-full text-sm text-red-600"><Tr text={error} /></p>}
        </div>
      )}
    </Card>
  );
}
