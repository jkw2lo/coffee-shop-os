"use client";

import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { deleteImport } from "@/lib/sales/actions";

export function DeleteImportButton({ id, label }: { id: string; label: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label={`Delete import ${label}`}
      disabled={pending}
      onClick={() => {
        if (confirm(`Delete "${label}" and the sales in it?`)) {
          startTransition(async () => void (await deleteImport(id)));
        }
      }}
      className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600"
    >
      <Trash2 className="size-4" />
    </button>
  );
}
