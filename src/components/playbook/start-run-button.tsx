"use client";

import { Tr } from "@/components/tr";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { startRun } from "@/lib/playbook/actions";

export function StartRunButton({
  checklistId,
  children,
  variant = "primary",
  size = "md",
}: {
  checklistId: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  size?: "sm" | "md" | "lg";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        variant={variant}
        size={size}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await startRun(checklistId);
            if (res.ok) router.push(`/playbook/runs/${res.data.runId}`);
            else setError(res.error);
          })
        }
      >
        {pending ? <Tr text={"Opening…"} /> : children}
      </Button>
      {error && <span className="text-sm text-red-600"><Tr text={error} /></span>}
    </>
  );
}
