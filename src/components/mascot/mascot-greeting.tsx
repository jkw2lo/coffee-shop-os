"use client";

import { useState } from "react";
import type { MascotMood, MascotSettings } from "@/core/mascot";
import { Mascot } from "./mascot";

/** The mascot with a speech bubble. Tap it for a bit of chatter. */
export function MascotGreeting({
  settings,
  mood,
  line,
  chatter,
}: {
  settings: MascotSettings;
  mood: MascotMood;
  line: string;
  chatter: string[];
}) {
  const [said, setSaid] = useState(line);
  const [hop, setHop] = useState(0);
  return (
    // Sits top right beside the greeting: a one-line speech bubble, mascot on the right.
    <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
      <p
        aria-live="polite"
        title={said}
        className="min-w-0 flex-1 truncate rounded-full bg-white px-3.5 py-1.5 text-sm text-stone-700 shadow-sm ring-1 ring-stone-200 sm:max-w-md sm:flex-none"
      >
        <span className="font-semibold text-brand-700">{settings.name}</span> {said}
      </p>
      <button
        type="button"
        aria-label={settings.name}
        onClick={() => {
          setHop((h) => h + 1);
          setSaid((current) => {
            const options = [line, ...chatter].filter((c) => c !== current);
            return options[(hop + 1) % options.length];
          });
        }}
        className="shrink-0 rounded-2xl focus-visible:outline-2"
      >
        <Mascot key={hop} settings={settings} mood={mood} title={settings.name} animated className={`size-12 sm:size-14 ${hop ? "mascot-hop" : ""}`} />
      </button>
    </div>
  );
}
