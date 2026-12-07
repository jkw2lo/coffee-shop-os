"use client";

import { LocalDate } from "@/components/local-date";
import { Tr } from "@/components/tr";
import { BellRing, Check } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { markRead } from "@/lib/training/receipt-actions";
import type { DocType, PendingRead } from "@/lib/training/receipts";

/** Asks the reader to confirm they've seen the latest change. */
export function ReadBanner({ docType, pending }: { docType: DocType; pending: PendingRead }) {
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();
  if (done) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-sky-50 px-4 py-3 ring-1 ring-sky-200 print:hidden">
      <BellRing className="size-5 shrink-0 text-sky-700" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold text-sky-950">{docType === "recipe" ? <Tr text={"This recipe changed"} /> : <Tr text={"This procedure changed"} />}{" "}
          <LocalDate value={pending.changedAt} options={{ month: "short", day: "numeric" }} />
          {pending.changedBy && ` (${pending.changedBy})`}
        </p>
        <p className="text-sky-900">{pending.changeNote}</p>
      </div>
      <Button
        variant="primary"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const res = await markRead(docType, pending.docId);
            if (res.ok) setDone(true);
          })
        }
      >
        <Check className="size-4" />{" "}<Tr text={"I've read this"} /></Button>
    </div>
  );
}
