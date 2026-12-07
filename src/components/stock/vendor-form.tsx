"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { WEEKDAYS, type Weekday } from "@/db/schema";
import { Button, buttonClass, Card, cn, Field, inputClass } from "@/components/ui";
import { saveVendor } from "@/lib/stock/actions";
import { WEEKDAY_LABELS } from "@/lib/stock/format";
import type { VendorFields } from "@/lib/stock/types";

const EMPTY: VendorFields = {
  name: "",
  repName: "",
  phone: "",
  email: "",
  accountNumber: "",
  website: "",
  orderDays: [],
  cutoffTime: null,
  deliveryDays: [],
  minimumOrder: null,
  paymentTerms: "",
  notes: "",
};

function DayPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Weekday[];
  onChange: (days: Weekday[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-stone-700">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {WEEKDAYS.map((d) => {
          const on = value.includes(d);
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((x) => x !== d) : [...value, d])}
              className={cn(
                "h-9 w-12 rounded-lg text-sm font-medium ring-1 ring-inset",
                on
                  ? "bg-brand-800 text-white ring-brand-800"
                  : "bg-white text-stone-600 ring-stone-300 hover:bg-stone-50",
              )}
            >
              {WEEKDAY_LABELS[d]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function VendorForm({ vendor }: { vendor?: VendorFields & { id: string } }) {
  const router = useRouter();
  const [v, setV] = useState<VendorFields>(vendor ?? EMPTY);
  const [minimum, setMinimum] = useState(vendor?.minimumOrder?.toString() ?? "");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof VendorFields>(key: K, value: VendorFields[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    const min = minimum.trim() === "" ? null : Number(minimum);
    if (min !== null && (!Number.isFinite(min) || min < 0)) {
      setFieldErrors({ minimumOrder: "Enter a dollar amount" });
      return;
    }
    startTransition(async () => {
      const res = await saveVendor({
        ...v,
        id: vendor?.id,
        cutoffTime: v.cutoffTime || null,
        minimumOrder: min,
      });
      if (res.ok) router.push(`/stock/vendors/${res.data.id}`);
      else {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
      }
    });
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <Card className="p-5">
        <h2 className="mb-4 font-semibold text-stone-900">Contact</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company name" error={fieldErrors.name} className="sm:col-span-2">
            <input
              className={inputClass}
              value={v.name}
              onChange={(e) => set("name", e.target.value)}
              autoFocus={!vendor}
              required
            />
          </Field>
          <Field label="Rep name">
            <input
              className={inputClass}
              value={v.repName}
              onChange={(e) => set("repName", e.target.value)}
            />
          </Field>
          <Field label="Phone" error={fieldErrors.phone}>
            <input
              className={inputClass}
              type="tel"
              value={v.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </Field>
          <Field label="Email" error={fieldErrors.email}>
            <input
              className={inputClass}
              type="email"
              value={v.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </Field>
          <Field label="Account number">
            <input
              className={inputClass}
              value={v.accountNumber}
              onChange={(e) => set("accountNumber", e.target.value)}
            />
          </Field>
          <Field
            label="Ordering website"
            error={fieldErrors.website}
            className="sm:col-span-2"
          >
            <input
              className={inputClass}
              type="url"
              placeholder="https://"
              value={v.website}
              onChange={(e) => set("website", e.target.value)}
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-semibold text-stone-900">Ordering</h2>
        <p className="mb-4 text-sm text-stone-500">
          Ordering will use this schedule to remind you before each cutoff.
        </p>
        <div className="space-y-4">
          <DayPicker
            label="Order days"
            value={v.orderDays}
            onChange={(d) => set("orderDays", d)}
          />
          <DayPicker
            label="Delivery days"
            value={v.deliveryDays}
            onChange={(d) => set("deliveryDays", d)}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Order cutoff" error={fieldErrors.cutoffTime}>
              <input
                className={inputClass}
                type="time"
                value={v.cutoffTime ?? ""}
                onChange={(e) => set("cutoffTime", e.target.value || null)}
              />
            </Field>
            <Field label="Minimum order ($)" error={fieldErrors.minimumOrder}>
              <input
                className={inputClass}
                inputMode="decimal"
                value={minimum}
                onChange={(e) => setMinimum(e.target.value)}
              />
            </Field>
            <Field label="Payment terms">
              <input
                className={inputClass}
                placeholder="e.g. Net 30"
                value={v.paymentTerms}
                onChange={(e) => set("paymentTerms", e.target.value)}
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <Field label="Notes" hint="Delivery instructions, credit policy, who to call for what">
          <textarea
            className={cn(inputClass, "min-h-20")}
            rows={3}
            value={v.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </Field>
      </Card>

      <div className="flex justify-end gap-2">
        <Link
          href={vendor ? `/stock/vendors/${vendor.id}` : "/stock/vendors"}
          className={buttonClass("ghost")}
        >
          Cancel
        </Link>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : vendor ? "Save vendor" : "Create vendor"}
        </Button>
      </div>
    </form>
  );
}
