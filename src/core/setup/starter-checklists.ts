import type { ChecklistItemKind } from "@/db/schema";

export type StarterChecklistItem = {
  label: string;
  kind?: ChecklistItemKind;
  unit?: string;
  min?: number;
  max?: number;
  required?: boolean;
};

export type StarterChecklist = {
  name: string;
  description: string;
  windowStart: string | null;
  windowEnd: string | null;
  days?: ("mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun")[];
  items: StarterChecklistItem[];
};

const FRIDGE = { kind: "temperature" as const, unit: "°F", min: 33, max: 41 };
const SANITIZER = { kind: "number" as const, unit: "ppm", min: 200, max: 400 };

/** Ready-made checklists most cafés use. Times are a starting point to edit. */
export const STARTER_CHECKLISTS: StarterChecklist[] = [
  {
    name: "Opening",
    description: "Before the doors open.",
    windowStart: "06:00",
    windowEnd: "07:00",
    items: [
      { label: "Espresso machine and grinders on" },
      { label: "Dial in espresso: shot time", kind: "number", unit: "s", min: 25, max: 32 },
      { label: "Milk fridge temperature", ...FRIDGE },
      { label: "Walk-in or main fridge temperature", ...FRIDGE },
      { label: "Sanitizer bucket strength", ...SANITIZER },
      { label: "Pastry case stocked and labeled" },
      { label: "Till counted" },
      { label: "Doors unlocked and sign flipped" },
    ],
  },
  {
    name: "Mid-day check",
    description: "Restock and re-check temperatures after the morning rush.",
    windowStart: "12:00",
    windowEnd: "14:00",
    items: [
      { label: "Cups, lids and sleeves restocked" },
      { label: "Milk fridge temperature", ...FRIDGE },
      { label: "Fresh sanitizer bucket", ...SANITIZER },
      { label: "Restroom checked and stocked" },
      { label: "Anything to tell the closing shift?", kind: "text", required: false },
    ],
  },
  {
    name: "Closing",
    description: "After the last customer.",
    windowStart: "18:00",
    windowEnd: "19:30",
    items: [
      { label: "Backflush espresso machine" },
      { label: "Steam wands soaked and cleaned" },
      { label: "Open milk labeled and dated" },
      { label: "Walk-in or main fridge temperature", ...FRIDGE },
      { label: "Floors swept and mopped" },
      { label: "Trash and recycling out" },
      { label: "Till counted and deposit prepared" },
      { label: "Lights off, alarm set, door locked" },
    ],
  },
  {
    name: "Weekly deep clean",
    description: "Once a week after close.",
    windowStart: null,
    windowEnd: null,
    days: ["mon"],
    items: [
      { label: "Portafilters and baskets soaked" },
      { label: "Grinder burrs brushed out" },
      { label: "Fridge gaskets wiped" },
      { label: "Ice machine bin sanitized" },
    ],
  },
];
