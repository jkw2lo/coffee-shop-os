"use client";

import { currencySymbol } from "@/core/currency";
import { ShopDate } from "@/components/local-date";
import { useLocale } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { SopLinks } from "@/components/playbook/sop-links";
import { useT } from "@/i18n/client";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  Check,
  ChevronRight,
  ExternalLink,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Badge, Button, Card, cn, Field, inputClass, LinkButton } from "@/components/ui";
import {
  completeTask,
  deleteTask,
  logRepair,
  reportIssue,
  resolveIssue,
  saveTask,
  setEquipmentArchived,
} from "@/lib/equipment/actions";
import { describeDays } from "@/core/equipment/due";
import { DUE_TONE, EQUIPMENT_KIND_LABELS } from "@/core/equipment/labels";
import type { EquipmentDetail, TaskRow } from "@/lib/equipment/queries";
import { formatMoney } from "@/core/money";
import { formatShopDate } from "@/core/playbook/time";

type Run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;

export function EquipmentDetailView({
  item,
  sops,
  today,
  can,
}: {
  item: EquipmentDetail;
  sops: { id: string; title: string }[];
  today: string;
  can: { manage: boolean; maintain: boolean };
}) {
  const t = useT();
  const locale = useLocale();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [panel, setPanel] = useState<"issue" | "repair" | "task" | null>(null);
  const [editingTask, setEditingTask] = useState<TaskRow | null>(null);

  const run: Run = (fn, after) => {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res.ok) after?.();
      else setError(res.error ?? "Something went wrong.");
    });
  };

  const openIssues = item.logs.filter((l) => l.kind === "issue" && !l.resolved);

  return (
    <div>
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/playbook/equipment" className="hover:text-stone-800"><Tr text={"Equipment"} /></Link>
        <ChevronRight className="size-4" />
        <span>{item.name}</span>
      </nav>

      <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Badge tone="brand" className="mb-1.5">
            <Tr text={EQUIPMENT_KIND_LABELS[item.kind]} />
          </Badge>
          {item.archived && <Badge className="mb-1.5 ml-1.5"><Tr text={"Archived"} /></Badge>}
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">{item.name}</h2>
          <p className="text-stone-500">
            {[item.make, item.model].filter(Boolean).join(" ")}
            {item.serialNumber && <span className="ml-2 font-mono text-sm"><Tr text={"S/N {serialNumber}"} vars={{ serialNumber: item.serialNumber }} /></span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can.maintain && !item.archived && (
            <Button variant="primary" onClick={() => setPanel(panel === "issue" ? null : "issue")}>
              <AlertTriangle className="size-4" />{" "}<Tr text={"Report a problem"} /></Button>
          )}
          {can.manage && (
            <>
              <LinkButton href={`/playbook/equipment/${item.id}/edit`}>
                <Pencil className="size-4" />{" "}<Tr text={"Edit"} /></LinkButton>
              <Button variant="ghost" disabled={pending} onClick={() => run(() => setEquipmentArchived(item.id, !item.archived))}>
                {item.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
                {item.archived ? <Tr text={"Restore"} /> : <Tr text={"Archive"} />}
              </Button>
            </>
          )}
        </div>
      </header>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"><Tr text={error} /></p>}

      {panel === "issue" && <IssueForm onSubmit={(d) => run(() => reportIssue(item.id, d), () => setPanel(null))} pending={pending} onCancel={() => setPanel(null)} />}

      {openIssues.length > 0 && (
        <Card className="mb-6 overflow-hidden ring-red-200">
          <h3 className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm font-semibold text-red-900"><Tr text={"Open problems ({length})"} vars={{ length: openIssues.length }} /></h3>
          <ul className="divide-y divide-stone-100">
            {openIssues.map((l) => (
              <IssueRow key={l.id} log={l} canResolve={can.manage} pending={pending} run={run} />
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
              <h3 className="font-semibold text-stone-900"><Tr text={"Maintenance schedule"} /></h3>
              {can.manage && (
                <Button size="sm" onClick={() => { setEditingTask(null); setPanel(panel === "task" ? null : "task"); }}>
                  <Plus className="size-4" />{" "}<Tr text={"Add task"} /></Button>
              )}
            </div>
            {(panel === "task" || editingTask) && (
              <TaskForm
                key={editingTask?.id ?? "new"}
                equipmentId={item.id}
                task={editingTask}
                sops={sops}
                today={today}
                pending={pending}
                onCancel={() => { setPanel(null); setEditingTask(null); }}
                onSave={(input) => run(() => saveTask(input), () => { setPanel(null); setEditingTask(null); })}
              />
            )}
            {item.tasks.length === 0 ? (
              <p className="px-4 py-5 text-sm text-stone-500"><Tr text={"No repeating maintenance yet."} /></p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {item.tasks.map((t) => (
                  <TaskRowView
                    key={t.id}
                    task={t}
                    can={can}
                    pending={pending}
                    onDone={(note) => run(() => completeTask(t.id, note))}
                    onEdit={() => { setPanel(null); setEditingTask(t); }}
                    onDelete={() => confirm(`Delete "${t.title}"?`) && run(() => deleteTask(t.id))}
                  />
                ))}
              </ul>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
              <h3 className="font-semibold text-stone-900"><Tr text={"History"} /></h3>
              {can.manage && (
                <Button size="sm" onClick={() => setPanel(panel === "repair" ? null : "repair")}>
                  <Wrench className="size-4" />{" "}<Tr text={"Log a repair"} /></Button>
              )}
            </div>
            {panel === "repair" && (
              <RepairForm
                today={today}
                pending={pending}
                onCancel={() => setPanel(null)}
                onSave={(r) => run(() => logRepair({ ...r, equipmentId: item.id }), () => setPanel(null))}
              />
            )}
            {item.logs.length === 0 ? (
              <p className="px-4 py-5 text-sm text-stone-500"><Tr text={"Nothing logged yet."} /></p>
            ) : (
              <ol className="divide-y divide-stone-100">
                {item.logs.map((l) => (
                  <li key={l.id} className="flex gap-3 px-4 py-2.5 text-sm">
                    <span className="w-20 shrink-0 text-stone-500"><ShopDate date={l.date} /></span>
                    <span className="min-w-0 flex-1">
                      <Badge tone={l.kind === "repair" ? "amber" : l.kind === "issue" ? "red" : "neutral"} className="mr-2">
                        {l.kind === "maintenance" ? <Tr text={"Maintenance"} /> : l.kind === "repair" ? <Tr text={"Repair"} /> : l.resolved ? <Tr text={"Problem · fixed"} /> : <Tr text={"Problem"} />}
                      </Badge>
                      <span className="text-stone-800">{l.description}</span>
                      {l.resolvedNote && l.kind === "issue" && (
                        <span className="block text-xs text-stone-500"><Tr text={"Fix: {resolvedNote}"} vars={{ resolvedNote: l.resolvedNote }} /></span>
                      )}
                      <span className="block text-xs text-stone-400">{l.recordedBy}</span>
                    </span>
                    {l.cost !== null && <span className="shrink-0 tabular-nums">{formatMoney(l.cost)}</span>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <aside className="space-y-6">
          <Card className="p-4">
            <h3 className="mb-2 text-sm font-semibold text-stone-900"><Tr text={"Service"} /></h3>
            {item.serviceName || item.servicePhone || item.serviceEmail ? (
              <div className="space-y-2 text-sm">
                {item.serviceName && <p className="font-medium text-stone-800">{item.serviceName}</p>}
                {item.servicePhone && (
                  <a href={`tel:${item.servicePhone}`} className="flex items-center gap-2 text-brand-700 hover:underline">
                    <Phone className="size-4" /> {item.servicePhone}
                  </a>
                )}
                {item.serviceEmail && (
                  <a href={`mailto:${item.serviceEmail}`} className="flex items-center gap-2 text-brand-700 hover:underline">
                    <Mail className="size-4" /> {item.serviceEmail}
                  </a>
                )}
              </div>
            ) : (
              <p className="text-sm text-stone-500"><Tr text={"No service contact yet."} /></p>
            )}
          </Card>
          <Card className="space-y-1.5 p-4 text-sm">
            <h3 className="mb-1 font-semibold text-stone-900"><Tr text={"Details"} /></h3>
            <p className="flex justify-between gap-3">
              <span className="text-stone-500"><Tr text={"Purchased"} /></span>
              <span>{item.purchaseDate ? formatShopDate(item.purchaseDate, { year: true, locale }) : "—"}</span>
            </p>
            <p className="flex justify-between gap-3">
              <span className="text-stone-500"><Tr text={"Warranty"} /></span>
              <span className={cn(item.warranty.status === "expired" && "text-stone-400", item.warranty.status === "urgent" && "text-amber-700")}>
                {item.warrantyUntil
                  ? t(item.warranty.status === "expired" ? "Ended {date}" : "Until {date}", { date: formatShopDate(item.warrantyUntil, { year: true, locale }) })
                  : "—"}
              </span>
            </p>
            {item.manualUrl && (
              <a href={item.manualUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 pt-1 font-medium text-brand-700 hover:underline">
                <ExternalLink className="size-4" />{" "}<Tr text={"Manual"} /></a>
            )}
            {item.notes && <p className="pt-2 whitespace-pre-line text-stone-600">{item.notes}</p>}
          </Card>
        </aside>
      </div>
    </div>
  );
}

function TaskRowView({
  task,
  can,
  pending,
  onDone,
  onEdit,
  onDelete,
}: {
  task: TaskRow;
  can: { manage: boolean; maintain: boolean };
  pending: boolean;
  onDone: (note: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const locale = useLocale();
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState("");
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-48 flex-1">
          <p className="font-medium text-stone-900">{task.title}</p>
          <p className="text-xs text-stone-500">{task.intervalDays > 1 ? <Tr text={"Every {intervalDays} days"} vars={{ intervalDays: task.intervalDays }} /> : <Tr text={"Every {intervalDays} day"} vars={{ intervalDays: task.intervalDays }} />} ·{" "}
            {task.lastDoneDate ? t("last done {date}", { date: formatShopDate(task.lastDoneDate, { locale }) }) : <Tr text={"never done"} />}
          </p>
          {task.sopId && task.sopTitle && <SopLinks id={task.sopId} title={task.sopTitle} className="mt-1" />}
        </div>
        <Badge tone={DUE_TONE[task.status]}>
          {task.status === "overdue" ? t("Overdue {n}d", { n: -task.daysLeft }) : task.status === "due" ? <Tr text={"Due today"} /> : t("Due {when}", { when: describeDays(task.daysLeft, t) })}
        </Badge>
        {can.maintain && !confirming && (
          <Button size="sm" variant={task.status === "ok" ? "secondary" : "primary"} disabled={pending} onClick={() => setConfirming(true)}>
            <Check className="size-4" />{" "}<Tr text={"Done"} /></Button>
        )}
        {can.manage && (
          <span className="flex">
            <button type="button" aria-label={t("Edit {title}", { title: task.title })} onClick={onEdit} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100">
              <Pencil className="size-4" />
            </button>
            <button type="button" aria-label={t("Delete {title}", { title: task.title })} onClick={onDelete} className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600">
              <Trash2 className="size-4" />
            </button>
          </span>
        )}
      </div>
      {confirming && (
        <form
          className="mt-2 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onDone(note);
            setConfirming(false);
            setNote("");
          }}
        >
          <input
            aria-label={t("Note")}
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("Optional note, e.g. Gaskets were cracked")}
            className={cn(inputClass, "min-w-56 flex-1")}
          />
          <Button type="submit" variant="primary" disabled={pending}><Tr text={"Mark done today"} /></Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}><Tr text={"Cancel"} /></Button>
        </form>
      )}
    </li>
  );
}

function TaskForm({
  equipmentId,
  task,
  sops,
  today,
  pending,
  onSave,
  onCancel,
}: {
  equipmentId: string;
  task: TaskRow | null;
  sops: { id: string; title: string }[];
  today: string;
  pending: boolean;
  onSave: (input: unknown) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const [title, setTitle] = useState(task?.title ?? "");
  const [every, setEvery] = useState(String(task?.intervalDays ?? 30));
  const [last, setLast] = useState(task?.lastDoneDate ?? "");
  const [sopId, setSopId] = useState(task?.sopId ?? "");
  return (
    <form
      className="grid gap-3 border-b border-stone-100 bg-stone-50/70 p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          id: task?.id,
          equipmentId,
          title,
          intervalDays: Number(every),
          lastDoneDate: last || null,
          sopId: sopId || null,
          notes: task?.notes ?? "",
        });
      }}
    >
      <Field label={t("Task")} className="sm:col-span-2">
        <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("e.g. Replace group gaskets and screens")} autoFocus required />
      </Field>
      <Field label={t("Every (days)")}>
        <input className={inputClass} inputMode="numeric" value={every} onChange={(e) => setEvery(e.target.value)} />
      </Field>
      <Field label={t("Last done")} hint={t("Leave empty if never")}>
        <input className={inputClass} type="date" max={today} value={last} onChange={(e) => setLast(e.target.value)} />
      </Field>
      <Field label={t("Procedure (optional)")} className="sm:col-span-2">
        <select className={inputClass} value={sopId} onChange={(e) => setSopId(e.target.value)}>
          <option value="">{t("None")}</option>
          {sops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button variant="ghost" onClick={onCancel}><Tr text={"Cancel"} /></Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {task ? <Tr text={"Save task"} /> : <Tr text={"Add task"} />}
        </Button>
      </div>
    </form>
  );
}

function RepairForm({
  today,
  pending,
  onSave,
  onCancel,
}: {
  today: string;
  pending: boolean;
  onSave: (r: { date: string; description: string; cost: number | null }) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const [date, setDate] = useState(today);
  const [description, setDescription] = useState("");
  const [cost, setCost] = useState("");
  return (
    <form
      className="grid gap-3 border-b border-stone-100 bg-stone-50/70 p-4 sm:grid-cols-[160px_1fr_120px]"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ date, description, cost: cost.trim() === "" ? null : Number(cost) });
      }}
    >
      <Field label={t("Date")}>
        <input className={inputClass} type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label={t("What was done")}>
        <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("e.g. Replaced steam valve")} autoFocus required />
      </Field>
      <Field label={t("Cost ({symbol})", { symbol: currencySymbol() })}>
        <input className={inputClass} inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-3">
        <Button variant="ghost" onClick={onCancel}><Tr text={"Cancel"} /></Button>
        <Button type="submit" variant="primary" disabled={pending}><Tr text={"Save repair"} /></Button>
      </div>
    </form>
  );
}

function IssueForm({ onSubmit, onCancel, pending }: { onSubmit: (d: string) => void; onCancel: () => void; pending: boolean }) {
  const t = useT();
  const [d, setD] = useState("");
  return (
    <Card className="mb-6 p-4 ring-red-200">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(d);
        }}
      >
        <Field label={t("What's wrong?")} hint={t("A manager sees this on Today and on this page.")}>
          <textarea
            className={cn(inputClass, "min-h-20")}
            value={d}
            onChange={(e) => setD(e.target.value)}
            placeholder={t("e.g. Group 2 is dripping and the shots run fast")}
            autoFocus
            required
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}><Tr text={"Cancel"} /></Button>
          <Button type="submit" variant="primary" disabled={pending}><Tr text={"Report problem"} /></Button>
        </div>
      </form>
    </Card>
  );
}

function IssueRow({
  log,
  canResolve,
  pending,
  run,
}: {
  log: EquipmentDetail["logs"][number];
  canResolve: boolean;
  pending: boolean;
  run: Run;
}) {
  const t = useT();
  const [resolving, setResolving] = useState(false);
  const [note, setNote] = useState("");
  return (
    <li className="px-4 py-3 text-sm">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-stone-900">{log.description}</p>
          <p className="text-xs text-stone-500">
            {log.recordedBy} · <ShopDate date={log.date} />
          </p>
        </div>
        {canResolve && !resolving && (
          <Button size="sm" onClick={() => setResolving(true)}><Tr text={"Mark fixed"} /></Button>
        )}
      </div>
      {resolving && (
        <form
          className="mt-2 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => resolveIssue(log.id, note), () => setResolving(false));
          }}
        >
          <input aria-label={t("How it was fixed")} autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("How was it fixed?")} className={cn(inputClass, "min-w-56 flex-1")} />
          <Button type="submit" variant="primary" disabled={pending}><Tr text={"Save"} /></Button>
          <Button variant="ghost" onClick={() => setResolving(false)}><Tr text={"Cancel"} /></Button>
        </form>
      )}
    </li>
  );
}
