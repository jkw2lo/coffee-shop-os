"use client";

import { Tr } from "@/components/tr";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { startOrder } from "@/lib/ordering/actions";

export function StartOrderButton({
  vendorId,
  children,
  variant = "primary",
}: {
  vendorId: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        size="sm"
        variant={variant}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await startOrder(vendorId);
            if (res.ok) router.push(`/stock/orders/${res.data.poId}`);
            else setError(res.error);
          })
        }
      >
        {pending ? <Tr text={"Opening…"} /> : children}
      </Button>
      {error && <span className="text-xs text-red-600"><Tr text={error} /></span>}
    </>
  );
}
