"use client";

import { InfoTip } from "@/components/info-tip";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EQUIPMENT_KINDS } from "@/db/schema";
import { Button, buttonClass, Card, cn, Field, inputClass } from "@/components/ui";
import { saveEquipment } from "@/lib/equipment/actions";
import { EQUIPMENT_KIND_LABELS } from "@/core/equipment/labels";
import type { EquipmentFields } from "@/lib/equipment/queries";

const EMPTY: EquipmentFields = {
  name: "",
  kind: "other",
  make: "",
  model: "",
  serialNumber: "",
  purchaseDate: null,
  warrantyUntil: null,
  serviceName: "",
  servicePhone: "",
  serviceEmail: "",
  manualUrl: "",
  notes: "",
};

export function EquipmentForm({ item }: { item?: EquipmentFields & { id: string } }) {
  const t = useT();
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty, t("You have unsaved changes. Leave without saving?"));
  const router = useRouter();
  const [v, setV] = useState<EquipmentFields>(item ?? EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof EquipmentFields>(k: K, value: EquipmentFields[K]) => setV((p) => ({ ...p, [k]: value }));
  const input = (k: keyof EquipmentFields, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input
      className={inputClass}
      value={(v[k] as string | null) ?? ""}
      onChange={(e) => set(k, (e.target.value || (props.type === "date" ? null : "")) as never)}
      {...props}
    />
  );

  return (
    <form
      onInput={() => setDirty(true)}
      onClickCapture={(e) => (e.target as HTMLElement).closest("button[type=button]") && setDirty(true)}
      className="max-w-3xl space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        startTransition(async () => {
          const res = await saveEquipment({ ...v, id: item?.id });
          if (res.ok) {
            setDirty(false);
            router.push(`/playbook/equipment/${res.data.id}`);
          }
          else setError(res.error);
        });
      }}
    >
      {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"><Tr text={error} /></p>}
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("Name")} hint={t("What staff call it, e.g. Espresso machine, Grinder 2")} className="sm:col-span-2">
            {input("name", { required: true, autoFocus: !item })}
          </Field>
          <Field label={t("Type")}>
            <select className={inputClass} value={v.kind} onChange={(e) => set("kind", e.target.value as EquipmentFields["kind"])}>
              {EQUIPMENT_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(EQUIPMENT_KIND_LABELS[k])}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Serial number")}>{input("serialNumber")}</Field>
          <Field label={t("Make")}>{input("make")}</Field>
          <Field label={t("Model")}>{input("model")}</Field>
          <Field label={t("Purchased")}>{input("purchaseDate", { type: "date" })}</Field>
          <Field label={t("Warranty until")}>{input("warrantyUntil", { type: "date" })}</Field>
          <Field label={t("Manual (link)")} className="sm:col-span-2">
            {input("manualUrl", { type: "url", placeholder: "https://" })}
          </Field>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="mb-4 flex items-center gap-1.5 font-semibold text-stone-900"><Tr text={"Who services it"} /><InfoTip id="equipment.service" /></h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t("Company or tech")}>{input("serviceName")}</Field>
          <Field label={t("Phone")}>{input("servicePhone", { type: "tel" })}</Field>
          <Field label={t("Email")}>{input("serviceEmail", { type: "email" })}</Field>
        </div>
      </Card>
      <Card className="p-5">
        <Field label={t("Notes")} hint={t("Quirks, settings, where the shut-off valve is")}>
          <textarea className={cn(inputClass, "min-h-20")} rows={3} value={v.notes} onChange={(e) => set("notes", e.target.value)} />
        </Field>
      </Card>
      <div className="flex justify-end gap-2">
        <Link href={item ? `/playbook/equipment/${item.id}` : "/playbook/equipment"} className={buttonClass("ghost")}><Tr text={"Cancel"} /></Link>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? <Tr text={"Saving…"} /> : item ? <Tr text={"Save"} /> : <Tr text={"Add equipment"} />}
        </Button>
      </div>
    </form>
  );
}
