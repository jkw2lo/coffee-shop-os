"use client";

import {
  AlertTriangle,
  Check,
  ChevronRight,
  ClipboardCopy,
  Mail,
  Minus,
  Phone,
  Plus,
  Send,
  Trash2,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Card, cn, Field, inputClass } from "@/components/ui";
import { OrderStatusBadge } from "@/components/ordering/order-status";
import { formatCount } from "@/lib/inventory/format";
import { formatMoney } from "@/lib/money";
import {
  addLine,
  cancelOrder,
  markOrderSent,
  receiveOrder,
  removeLine,
  setLinePacks,
  updateOrderDetails,
} from "@/lib/ordering/actions";
import { buildOrderText } from "@/lib/ordering/format";
import type { OrderDetail, OrderLineRow } from "@/lib/ordering/types";
import { formatShopDate } from "@/lib/playbook/time";
import { formatNumber } from "@/lib/recipes/format";

export function OrderView({
  order,
  showCosts,
  can,
}: {
  order: OrderDetail;
  showCosts: boolean;
  can: { draft: boolean; send: boolean; receive: boolean };
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [sending, setSending] = useState(false);

  const total = order.lines.reduce((s, l) => s + l.packsOrdered * l.packPrice, 0);
  const belowMinimum = order.vendor.minimumOrder !== null && total < order.vendor.minimumOrder;
  const draft = order.status === "draft";
  const editable = draft && can.draft;

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res.ok) after?.();
      else setError(res.error ?? "Something went wrong.");
    });
  }

  const text = buildOrderText({
    shopName: order.shopName,
    vendorName: order.vendor.name,
    repName: order.vendor.repName,
    accountNumber: order.vendor.accountNumber,
    expectedDate: order.expectedDate,
    note: order.note,
    lines: order.lines,
  });

  return (
    <div className="mx-auto max-w-4xl">
      <nav className="mb-3 flex items-center gap-1 text-sm text-stone-500">
        <Link href="/stock/orders" className="hover:text-stone-800">
          Orders
        </Link>
        <ChevronRight className="size-4" />
        <span>{order.vendor.name}</span>
      </nav>

      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1">
            <OrderStatusBadge status={order.status} />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900">
            <Link href={`/stock/vendors/${order.vendor.id}`} className="hover:underline">
              {order.vendor.name}
            </Link>
          </h2>
          <p className="text-stone-500">
            Order for {formatShopDate(order.orderDate, { year: true })}
            {order.expectedDate && ` · delivery ${formatShopDate(order.expectedDate)}`}
          </p>
          {order.sentAt && (
            <p className="text-sm text-stone-500">
              Sent by {order.sentBy} {new Date(order.sentAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          )}
          {order.receivedAt && (
            <p className="text-sm text-stone-500">
              Received by {order.receivedBy}{" "}
              {new Date(order.receivedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {order.vendor.phone && (
            <a
              href={`tel:${order.vendor.phone}`}
              className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-50"
            >
              <Phone className="size-4" /> Call
            </a>
          )}
          {((draft && can.draft) || (order.status === "sent" && can.send)) && (
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => {
                const msg = draft ? "Delete this draft order?" : "Cancel this order? Tell the vendor too.";
                if (confirm(msg)) run(() => cancelOrder(order.id), () => router.push("/stock/orders"));
              }}
            >
              <Trash2 className="size-4" /> {draft ? "Delete draft" : "Cancel order"}
            </Button>
          )}
        </div>
      </header>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {order.status === "sent" ? (
        can.receive ? (
          <ReceiveForm order={order} pending={pending} run={run} />
        ) : (
          <Card className="p-4 text-sm text-stone-600">Waiting for delivery. A shift lead or manager receives it.</Card>
        )
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50 text-left text-xs text-stone-500">
                  <th className="px-4 py-2 font-medium">Item</th>
                  <th className="px-3 py-2 text-right font-medium">On hand / par</th>
                  <th className="px-3 py-2 text-center font-medium">
                    {order.status === "received" ? "Ordered → received" : "Packs"}
                  </th>
                  {showCosts && <th className="px-4 py-2 text-right font-medium">Total</th>}
                  {editable && <th className="w-10" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {order.lines.map((l) => (
                  <LineRow key={l.id} line={l} editable={editable} showCosts={showCosts} run={run} pending={pending} />
                ))}
                {order.lines.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-stone-500">
                      Nothing from this vendor is below par. Add items below if you need
                      them anyway.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {editable && order.addable.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 px-4 py-3">
              <label htmlFor="add-item" className="text-sm text-stone-600">
                Add an item
              </label>
              <select
                id="add-item"
                className={cn(inputClass, "w-80!")}
                value=""
                disabled={pending}
                onChange={(e) => e.target.value && run(() => addLine(order.id, e.target.value))}
              >
                <option value="">Choose from {order.vendor.name}…</option>
                {order.addable.map((a) => (
                  <option key={a.vendorItemId} value={a.vendorItemId}>
                    {a.itemName} · {a.packDescription}
                    {a.suggested > 0 ? ` · suggest ${a.suggested}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
          {showCosts && (
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-100 bg-stone-50/60 px-4 py-3">
              {belowMinimum && (
                <span className="flex items-center gap-1.5 text-sm text-amber-800">
                  <AlertTriangle className="size-4" />
                  Below the {formatMoney(order.vendor.minimumOrder)} minimum
                </span>
              )}
              <span className="text-sm text-stone-600">Estimated total</span>
              <span className="text-lg font-semibold tabular-nums">{formatMoney(total)}</span>
            </div>
          )}
        </Card>
      )}

      {editable && (
        <>
          <DetailsForm order={order} run={run} pending={pending} />
          <div className="sticky bottom-16 mt-4 flex flex-wrap items-center justify-end gap-3 rounded-xl bg-white/95 p-4 ring-1 ring-stone-200 backdrop-blur lg:bottom-4">
            <span className="mr-auto text-sm text-stone-600">
              Saved as a draft. Send it when it&apos;s ready.
            </span>
            {can.send ? (
              <Button
                variant="primary"
                size="lg"
                disabled={pending || !order.lines.some((l) => l.packsOrdered > 0)}
                onClick={() => setSending(true)}
              >
                <Send className="size-4" /> Send order
              </Button>
            ) : (
              <span className="text-sm text-stone-500">A manager sends the order.</span>
            )}
          </div>
        </>
      )}

      {(sending || order.status === "sent") && (
        <SendPanel
          text={text}
          order={order}
          onMarkSent={
            draft && can.send ? () => run(() => markOrderSent(order.id), () => setSending(false)) : undefined
          }
          onClose={draft ? () => setSending(false) : undefined}
          pending={pending}
        />
      )}
    </div>
  );
}

function LineRow({
  line: l,
  editable,
  showCosts,
  run,
  pending,
}: {
  line: OrderLineRow;
  editable: boolean;
  showCosts: boolean;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>) => void;
  pending: boolean;
}) {
  const short = l.packsReceived !== null && l.packsReceived < l.packsOrdered;
  return (
    <tr className={cn(short && "bg-red-50/60")}>
      <td className="px-4 py-2.5">
        <span className="font-medium text-stone-900">{l.itemName}</span>
        <span className="block text-xs text-stone-500">
          {l.packDescription}
          {l.sku && ` · #${l.sku}`}
          {showCosts && ` · ${formatMoney(l.packPrice)}`}
        </span>
        {l.receivedNote && <span className="block text-xs text-red-700">{l.receivedNote}</span>}
      </td>
      <td className="px-3 py-2.5 text-right whitespace-nowrap text-stone-600 tabular-nums">
        {formatCount(l.onHandBase, l.countFactor, l.countUnit)}
        <span className="block text-xs text-stone-400">
          par {l.parLevel === null ? "—" : `${l.parLevel} ${l.countUnit}`}
        </span>
      </td>
      <td className="px-3 py-2.5">
        {editable ? (
          <div className="flex items-center justify-center gap-1">
            <button
              type="button"
              aria-label={`One fewer ${l.itemName}`}
              disabled={pending || l.packsOrdered <= 0}
              onClick={() => run(() => setLinePacks(l.id, Math.max(0, l.packsOrdered - 1)))}
              className="flex size-9 items-center justify-center rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 disabled:opacity-40"
            >
              <Minus className="size-4" />
            </button>
            <input
              key={`${l.id}-${l.packsOrdered}`}
              aria-label={`${l.itemName} packs`}
              inputMode="decimal"
              defaultValue={l.packsOrdered}
              onBlur={(e) => {
                const n = Number(e.currentTarget.value);
                if (Number.isFinite(n) && n >= 0 && n !== l.packsOrdered) run(() => setLinePacks(l.id, n));
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className={cn(inputClass, "h-9 w-16! text-center font-semibold tabular-nums")}
            />
            <button
              type="button"
              aria-label={`One more ${l.itemName}`}
              disabled={pending}
              onClick={() => run(() => setLinePacks(l.id, l.packsOrdered + 1))}
              className="flex size-9 items-center justify-center rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 disabled:opacity-40"
            >
              <Plus className="size-4" />
            </button>
          </div>
        ) : (
          <span className="block text-center font-semibold tabular-nums">
            {formatNumber(l.packsOrdered)}
            {l.packsReceived !== null && (
              <span className={cn(short ? "text-red-700" : "text-emerald-700")}>
                {" → "}
                {formatNumber(l.packsReceived)}
              </span>
            )}
          </span>
        )}
        {editable && l.suggested !== l.packsOrdered && l.suggested > 0 && (
          <span className="mt-0.5 block text-center text-xs text-stone-400">suggested {l.suggested}</span>
        )}
      </td>
      {showCosts && (
        <td className="px-4 py-2.5 text-right font-medium tabular-nums">
          {formatMoney(l.packsOrdered * l.packPrice)}
        </td>
      )}
      {editable && (
        <td className="px-2 py-2.5">
          <button
            type="button"
            aria-label={`Remove ${l.itemName}`}
            disabled={pending}
            onClick={() => run(() => removeLine(l.id))}
            className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600"
          >
            <Trash2 className="size-4" />
          </button>
        </td>
      )}
    </tr>
  );
}

function DetailsForm({
  order,
  run,
  pending,
}: {
  order: OrderDetail;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>) => void;
  pending: boolean;
}) {
  const [note, setNote] = useState(order.note);
  const [expected, setExpected] = useState(order.expectedDate ?? "");
  const dirty = note !== order.note || expected !== (order.expectedDate ?? "");
  return (
    <Card className="mt-4 p-4">
      <div className="grid gap-4 sm:grid-cols-[180px_1fr_auto] sm:items-end">
        <Field label="Delivery date">
          <input
            type="date"
            className={inputClass}
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
          />
        </Field>
        <Field label="Note to the vendor">
          <input
            className={inputClass}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Please deliver before 7am"
          />
        </Field>
        <Button
          disabled={!dirty || pending}
          onClick={() => run(() => updateOrderDetails(order.id, { note, expectedDate: expected || null }))}
        >
          Save
        </Button>
      </div>
    </Card>
  );
}

function SendPanel({
  text,
  order,
  onMarkSent,
  onClose,
  pending,
}: {
  text: string;
  order: OrderDetail;
  onMarkSent?: () => void;
  onClose?: () => void;
  pending: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const subject = `Order from ${order.shopName}${order.expectedDate ? ` for ${formatShopDate(order.expectedDate)}` : ""}`;
  return (
    <Card className="mt-4 p-5">
      <h3 className="font-semibold text-stone-900">{onMarkSent ? "Send this order" : "Order as sent"}</h3>
      {onMarkSent && (
        <p className="mb-3 text-sm text-stone-500">
          Email it, paste it into the vendor&apos;s portal, or read it over the phone. Then
          mark it as sent.
        </p>
      )}
      <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-stone-50 p-3 font-sans text-sm whitespace-pre-wrap text-stone-800 ring-1 ring-stone-200">
        {text}
      </pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? <Check className="size-4" /> : <ClipboardCopy className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </Button>
        {order.vendor.email && (
          <a
            href={`mailto:${order.vendor.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-stone-800 ring-1 ring-stone-300 ring-inset hover:bg-stone-50"
          >
            <Mail className="size-4" /> Email {order.vendor.email}
          </a>
        )}
        {order.vendor.website && (
          <a
            href={order.vendor.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center rounded-lg bg-white px-4 text-sm font-medium text-stone-800 ring-1 ring-stone-300 ring-inset hover:bg-stone-50"
          >
            Ordering site
          </a>
        )}
        {onMarkSent && (
          <div className="ml-auto flex gap-2">
            {onClose && (
              <Button variant="ghost" onClick={onClose}>
                Not yet
              </Button>
            )}
            <Button variant="primary" onClick={onMarkSent} disabled={pending}>
              <Check className="size-4" /> Mark as sent
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

function ReceiveForm({
  order,
  pending,
  run,
}: {
  order: OrderDetail;
  pending: boolean;
  run: (fn: () => Promise<{ ok: boolean; error?: string }>) => void;
}) {
  const [received, setReceived] = useState<Record<string, string>>(() =>
    Object.fromEntries(order.lines.map((l) => [l.id, String(l.packsOrdered)])),
  );
  const [notes, setNotes] = useState<Record<string, string>>({});

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-stone-100 px-4 py-3">
        <Truck className="size-5 text-stone-400" />
        <h3 className="font-semibold text-stone-900">Receive the delivery</h3>
        <span className="text-sm text-stone-500">Check each line against what arrived.</span>
      </div>
      <ul className="divide-y divide-stone-100">
        {order.lines.map((l) => {
          const got = Number(received[l.id]);
          const short = Number.isFinite(got) && got < l.packsOrdered;
          return (
            <li key={l.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", short && "bg-red-50/60")}>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-stone-900">{l.itemName}</p>
                <p className="text-xs text-stone-500">
                  Ordered {formatNumber(l.packsOrdered)} × {l.packDescription}
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm text-stone-600">
                Received
                <input
                  aria-label={`${l.itemName} packs received`}
                  inputMode="decimal"
                  value={received[l.id] ?? ""}
                  onChange={(e) => setReceived({ ...received, [l.id]: e.target.value })}
                  className={cn(inputClass, "h-10 w-20! text-center font-semibold tabular-nums", short && "ring-red-400")}
                />
              </label>
              {short && (
                <input
                  aria-label={`${l.itemName} note`}
                  value={notes[l.id] ?? ""}
                  onChange={(e) => setNotes({ ...notes, [l.id]: e.target.value })}
                  placeholder="What happened? e.g. Out of stock, credit promised"
                  className={cn(inputClass, "basis-full sm:ml-auto sm:basis-80")}
                />
              )}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-end justify-end gap-3 border-t border-stone-100 bg-stone-50/60 px-4 py-3">
        <Button
          variant="primary"
          size="lg"
          disabled={pending}
          onClick={() =>
            run(() =>
              receiveOrder({
                poId: order.id,
                lines: order.lines.map((l) => ({
                  lineId: l.id,
                  packsReceived: Number(received[l.id]) || 0,
                  note: notes[l.id] ?? "",
                })),
              }),
            )
          }
        >
          <Check className="size-5" /> Receive and add to stock
        </Button>
      </div>
    </Card>
  );
}
