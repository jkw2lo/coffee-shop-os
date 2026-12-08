"use client";

import { Power } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui";
import { Tr } from "@/components/tr";
import { setAiPaused } from "@/lib/ai/actions";

/** One tap for the owner to turn the AI helper on or off for the shop. */
export function AiSwitch({ paused }: { paused: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant={paused ? "primary" : "ghost"}
      disabled={pending}
      onClick={() => startTransition(async () => void (await setAiPaused(!paused)))}
    >
      <Power className="size-4" /> {paused ? <Tr text={"Turn it on"} /> : <Tr text={"Turn off"} />}
    </Button>
  );
}
