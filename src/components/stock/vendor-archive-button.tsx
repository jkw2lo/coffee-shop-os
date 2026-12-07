"use client";

import { Tr } from "@/components/tr";
import { Archive, ArchiveRestore } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { setVendorArchived } from "@/lib/stock/actions";

export function VendorArchiveButton({ id, archived }: { id: string; archived: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button
        variant="ghost"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await setVendorArchived(id, !archived);
            if (!res.ok) setError(res.error);
          })
        }
      >
        {archived ? (
          <>
            <ArchiveRestore className="size-4" />{" "}<Tr text={"Restore"} /></>
        ) : (
          <>
            <Archive className="size-4" />{" "}<Tr text={"Archive"} /></>
        )}
      </Button>
      {error && <p className="text-sm text-red-600"><Tr text={error} /></p>}
    </>
  );
}
