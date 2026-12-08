"use client";

import { useLocale } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { InfoTip } from "@/components/info-tip";
import { Archive, ExternalLink, Pencil, Plus, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { COMPLIANCE_KINDS, type ComplianceKind } from "@/db/schema";
import { Badge, Button, Card, cn, EmptyState, Field, inputClass } from "@/components/ui";
import { saveComplianceItem, setComplianceArchived } from "@/lib/equipment/actions";
import { describeDays } from "@/core/equipment/due";
import { COMPLIANCE_KIND_LABELS, EXPIRY_LABEL, EXPIRY_TONE } from "@/core/equipment/labels";
import type { ComplianceRow } from "@/lib/equipment/queries";
import { formatShopDate } from "@/core/playbook/time";

export function ComplianceManager({ rows, canEdit }: { rows: ComplianceRow[]; canEdit: boolean }) {
  const locale = useLocale();
  const t = useT();
  const [editing, setEditing] = useState<ComplianceRow | "new" | null>(null);
  const [pending, startTransition] = useTransition();
  const active = rows.filter((r) => !r.archived);
  const attention = active.filter((r) => r.status === "expired" || r.status === "urgent").length;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-600"><Tr text={"Licenses, permits, inspections, insurance and food handler cards. Anything expiring within 30 days shows on Today."} />{" "}<InfoTip id="playbook.compliance" />
          {attention > 0 && <span className="ml-1 font-medium text-red-700"><Tr text={"{attention} need attention."} vars={{ attention }} /></span>}
        </p>
        {canEdit && (
          <Button variant="primary" className="shrink-0" onClick={() => setEditing("new")}>
            <Plus className="size-4" />{" "}<Tr text={"Add record"} /></Button>
        )}
      </div>

      {active.length === 0 ? (
        <EmptyState title={t("Nothing tracked yet")} description={t("Start with your health permit, business license and food handler cards.")} />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                  <th className="px-4 py-2 font-medium"><Tr text={"What"} /></th>
                  <th className="px-3 py-2 font-medium"><Tr text={"Holder"} /></th>
                  <th className="px-3 py-2 font-medium"><Tr text={"Expires"} /></th>
                  <th className="px-3 py-2 font-medium"><Tr text={"Status"} /></th>
                  {canEdit && <th className="w-20 px-2 py-2" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {active.map((r) => (
                  <tr key={r.id} className={cn(r.status === "expired" && "bg-red-50/60")}>
                    <td className="px-4 py-2.5">
                      <span className="font-medium text-stone-900">{r.name}</span>
                      <span className="block text-xs text-stone-500">
                        <Tr text={COMPLIANCE_KIND_LABELS[r.kind]} />
                        {r.reference && ` · #${r.reference}`}
                        {r.documentUrl && (
                          <a href={r.documentUrl} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-0.5 text-brand-700 hover:underline"><Tr text={"Document"} />{" "}<ExternalLink className="size-3" />
                          </a>
                        )}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-stone-600">{r.holder || <Tr text={"Shop"} />}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-stone-700">
                      {r.expiresDate ? formatShopDate(r.expiresDate, { year: true, locale }) : "—"}
                      {r.daysLeft !== null && <span className="block text-xs text-stone-500">{describeDays(r.daysLeft, t)}</span>}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={EXPIRY_TONE[r.status]}><Tr text={EXPIRY_LABEL[r.status]} /></Badge>
                    </td>
                    {canEdit && (
                      <td className="px-2 py-2.5 text-right whitespace-nowrap">
                        <button type="button" aria-label={t("Edit {name}", { name: r.name })} onClick={() => setEditing(r)} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100">
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={t("Archive {name}", { name: r.name })}
                          disabled={pending}
                          onClick={() => confirm(`Archive "${r.name}"?`) && startTransition(async () => void (await setComplianceArchived(r.id, true)))}
                          className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100"
                        >
                          <Archive className="size-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {editing && <ComplianceDialog item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ComplianceDialog({ item, onClose }: { item: ComplianceRow | null; onClose: () => void }) {
  const t = useT();
  const [v, setV] = useState({
    name: item?.name ?? "",
    kind: (item?.kind ?? "permit") as ComplianceKind,
    holder: item?.holder ?? "",
    reference: item?.reference ?? "",
    issuedDate: item?.issuedDate ?? "",
    expiresDate: item?.expiresDate ?? "",
    documentUrl: item?.documentUrl ?? "",
    notes: item?.notes ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.value });

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/40 p-4 sm:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="compliance-title" className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="compliance-title" className="text-lg font-semibold">{item ? `Edit ${item.name}` : <Tr text={"Add a record"} />}</h2>
          <button type="button" aria-label={t("Close")} onClick={onClose} className="rounded-md p-1 text-stone-400 hover:bg-stone-100">
            <X className="size-5" />
          </button>
        </div>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            startTransition(async () => {
              const res = await saveComplianceItem({
                ...v,
                id: item?.id,
                issuedDate: v.issuedDate || null,
                expiresDate: v.expiresDate || null,
              });
              if (res.ok) onClose();
              else setError(res.error);
            });
          }}
        >
          <Field label={t("Name")} className="sm:col-span-2">
            <input className={inputClass} value={v.name} onChange={set("name")} placeholder={t("e.g. Health permit")} autoFocus required />
          </Field>
          <Field label={t("Type")}>
            <select className={inputClass} value={v.kind} onChange={set("kind")}>
              {COMPLIANCE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(COMPLIANCE_KIND_LABELS[k])}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Holder")} hint={t("Leave empty for the shop")}>
            <input className={inputClass} value={v.holder} onChange={set("holder")} placeholder={t("e.g. Maya")} />
          </Field>
          <Field label={t("Issued")}>
            <input className={inputClass} type="date" value={v.issuedDate} onChange={set("issuedDate")} />
          </Field>
          <Field label={t("Expires")}>
            <input className={inputClass} type="date" value={v.expiresDate} onChange={set("expiresDate")} />
          </Field>
          <Field label={t("Number / reference")}>
            <input className={inputClass} value={v.reference} onChange={set("reference")} />
          </Field>
          <Field label={t("Document link")}>
            <input className={inputClass} type="url" value={v.documentUrl} onChange={set("documentUrl")} placeholder={t("https://")} />
          </Field>
          <Field label={t("Notes")} className="sm:col-span-2">
            <textarea className={cn(inputClass, "min-h-16")} rows={2} value={v.notes} onChange={set("notes")} placeholder={t("Who to call to renew, cost, what's needed")} />
          </Field>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2"><Tr text={error} /></p>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="ghost" onClick={onClose}><Tr text={"Cancel"} /></Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? <Tr text={"Saving…"} /> : <Tr text={"Save"} />}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
