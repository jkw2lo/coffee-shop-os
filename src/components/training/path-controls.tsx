"use client";

import { useT } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { Archive, ArchiveRestore, UserPlus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { Button, Card } from "@/components/ui";
import { assignPath, setPathArchived, unassign } from "@/lib/training/actions";

export function AssignPanel({
  pathId,
  people,
}: {
  pathId: string;
  people: { id: string; name: string; role: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  if (!people.length) return <p className="text-sm text-stone-500"><Tr text={"Everyone is already assigned."} /></p>;
  if (!open) {
    return (
      <Button variant="primary" onClick={() => setOpen(true)}>
        <UserPlus className="size-4" />{" "}<Tr text={"Assign people"} /></Button>
    );
  }
  return (
    <Card className="p-4">
      <p className="mb-2 text-sm font-medium text-stone-800"><Tr text={"Who should do this training?"} /></p>
      <div className="mb-3 flex flex-wrap gap-2">
        {people.map((p) => {
          const on = picked.includes(p.id);
          return (
            <label key={p.id} className="flex items-center gap-2 rounded-lg bg-stone-50 px-3 py-2 text-sm ring-1 ring-stone-200">
              <input
                type="checkbox"
                checked={on}
                onChange={() => setPicked(on ? picked.filter((x) => x !== p.id) : [...picked, p.id])}
                className="size-4 accent-brand-700"
              />
              {p.name}
              <span className="text-xs text-stone-400">{p.role}</span>
            </label>
          );
        })}
      </div>
      {message && <p className="mb-2 text-sm text-red-700"><Tr text={message} /></p>}
      <div className="flex gap-2">
        <Button
          variant="primary"
          disabled={pending || !picked.length}
          onClick={() =>
            startTransition(async () => {
              const res = await assignPath(pathId, picked);
              if (res.ok) {
                setOpen(false);
                setPicked([]);
              } else setMessage(res.error);
            })
          }
        ><Tr text={"Assign"} />{" "}{picked.length || ""}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}><Tr text={"Cancel"} /></Button>
      </div>
    </Card>
  );
}

export function UnassignButton({ id, name }: { id: string; name: string }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-label={t("Remove {name} from this path", { name })}
      disabled={pending}
      onClick={() => confirm(t("Remove {name} from this path? Their progress is deleted.", { name })) && startTransition(async () => void (await unassign(id)))}
      className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-red-600"
    >
      <X className="size-4" />
    </button>
  );
}

export function ArchivePathButton({ id, archived }: { id: string; archived: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button variant="ghost" disabled={pending} onClick={() => startTransition(async () => void (await setPathArchived(id, !archived)))}>
      {archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
      {archived ? <Tr text={"Restore"} /> : <Tr text={"Archive"} />}
    </Button>
  );
}
