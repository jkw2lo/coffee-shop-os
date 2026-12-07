"use client";

import { Tr } from "@/components/tr";
import { ClipboardList } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { startCount } from "@/lib/inventory/actions";

export function StartCountButton({ resume }: { resume: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        variant="primary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await startCount();
            if (res.ok) router.push(`/stock/inventory/counts/${res.data.countId}`);
            else setError(res.error);
          })
        }
      >
        <ClipboardList className="size-4" /> {resume ? <Tr text={"Continue count"} /> : <Tr text={"Start a count"} />}
      </Button>
      {error && <span className="text-sm text-red-600"><Tr text={error} /></span>}
    </>
  );
}
