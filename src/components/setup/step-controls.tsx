"use client";

import { Tr } from "@/components/tr";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { confirmShopDetails, setGuideHidden, setStepSkipped } from "@/lib/setup/actions";
import type { SetupStepId } from "@/lib/setup/progress";

export function StepControls({
  id,
  status,
  optional,
}: {
  id: SetupStepId;
  status: "done" | "skipped" | "todo";
  optional: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Something went wrong.");
    });

  if (status === "done") return null;
  return (
    <span className="flex flex-wrap items-center gap-2">
      {id === "shop" && (
        <Button size="sm" variant="primary" disabled={pending} onClick={() => run(confirmShopDetails)}><Tr text={"Looks right"} /></Button>
      )}
      {status === "skipped" ? (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setStepSkipped(id, false))}><Tr text={"Undo skip"} /></Button>
      ) : (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setStepSkipped(id, true))}>
          {optional ? <Tr text={"Not for us"} /> : <Tr text={"Skip for now"} />}
        </Button>
      )}
      {error && <span className="text-sm text-red-600"><Tr text={error} /></span>}
    </span>
  );
}

export function HideGuideButton({ hidden, label }: { hidden: boolean; label?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => startTransition(async () => void (await setGuideHidden(!hidden)))}
    >
      {label ?? (hidden ? <Tr text={"Show on Today"} /> : <Tr text={"Hide from Today"} />)}
    </Button>
  );
}
