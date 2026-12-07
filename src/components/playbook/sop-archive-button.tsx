"use client";

import { Archive, ArchiveRestore } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui";
import { setSopArchived } from "@/lib/playbook/actions";

export function SopArchiveButton({ id, archived }: { id: string; archived: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      disabled={pending}
      onClick={() => startTransition(async () => void (await setSopArchived(id, !archived)))}
    >
      {archived ? (
        <>
          <ArchiveRestore className="size-4" /> Restore
        </>
      ) : (
        <>
          <Archive className="size-4" /> Archive
        </>
      )}
    </Button>
  );
}
