import { z } from "zod";
import { CHECKLIST_ITEM_KINDS, WEEKDAYS } from "@/db/schema";

const trimmed = (max: number) => z.string().trim().max(max);
const hhmm = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 06:30")
  .nullable();

export const sopInputSchema = z.object({
  id: z.uuid().optional(),
  title: trimmed(120).min(1, "Give the procedure a title"),
  category: trimmed(60),
  summary: trimmed(1000),
  status: z.enum(["active", "draft"]),
  changeNote: trimmed(300),
  steps: z
    .array(
      z.object({ id: z.uuid(), text: trimmed(1000).min(1), note: trimmed(500), photo: z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/, "Bad photo").nullable().optional(), timerSeconds: z.number().int().min(5, "Timers need at least 5 seconds").max(4 * 3600, "Timers can be up to 4 hours").nullable().optional() }),
    )
    .min(1, "Add at least one step")
    .max(60),
  notify: z.boolean().optional(),
});
export type SopInput = z.infer<typeof sopInputSchema>;

export const checklistInputSchema = z
  .object({
    id: z.uuid().optional(),
    name: trimmed(120).min(1, "Give the checklist a name"),
    description: trimmed(1000),
    days: z.array(z.enum(WEEKDAYS)).min(1, "Pick at least one day"),
    windowStart: hhmm,
    windowEnd: hhmm,
    items: z
      .array(
        z
          .object({
            id: z.uuid(),
            label: trimmed(200).min(1, "Every item needs a label"),
            kind: z.enum(CHECKLIST_ITEM_KINDS),
            unit: trimmed(20),
            min: z.number().finite().nullable(),
            max: z.number().finite().nullable(),
            required: z.boolean(),
            sopId: z.uuid().nullable(),
          })
          .refine((i) => i.min === null || i.max === null || i.min <= i.max, {
            message: "Minimum can't be more than maximum",
          }),
      )
      .min(1, "Add at least one item")
      .max(80),
  })
  .refine(
    (c) => !c.windowStart || !c.windowEnd || c.windowStart < c.windowEnd,
    { message: "The window must end after it starts", path: ["windowEnd"] },
  );
export type ChecklistInput = z.infer<typeof checklistInputSchema>;

export const resultInputSchema = z.object({
  runId: z.uuid(),
  itemId: z.uuid(),
  done: z.boolean().optional(),
  value: z.number().finite().nullable().optional(),
  text: trimmed(1000).optional(),
  note: trimmed(1000).optional(),
});
export type ResultInput = z.infer<typeof resultInputSchema>;
