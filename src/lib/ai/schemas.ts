import { z } from "zod";

/** What the trend scan returns. Kept small so it fits a card on Today. */
export const trendReportSchema = z.object({
  summary: z.string().describe("One or two sentences on what is trending for cafés right now."),
  ideas: z
    .array(
      z.object({
        name: z.string().describe("Short working name for staff, e.g. 'Iced ube latte'."),
        boardName: z.string().describe("Customer-facing name for the menu board."),
        type: z.enum(["drink", "food"]),
        why: z.string().describe("Why it is trending now, in one or two sentences."),
        howToMake: z.string().describe("A short starting recipe a barista could test."),
        ingredients: z.array(z.string()).describe("Main ingredients, simplest first."),
        reuses: z.string().describe("What the shop already stocks that this reuses, or empty."),
        effort: z.enum(["easy", "medium", "hard"]),
        lasts: z.enum(["days", "weeks", "season", "lasting"]).describe("How long the wave is likely to last."),
      }),
    )
    .describe("Three to five ideas, best fit first."),
});
export type TrendReport = z.infer<typeof trendReportSchema>;
export type TrendIdea = TrendReport["ideas"][number];

export const LASTS_LABELS: Record<TrendLasts, string> = {
  days: "A quick wave",
  weeks: "A few weeks",
  season: "All season",
  lasting: "Here to stay",
};
export const EFFORT_LABELS: Record<TrendEffort, string> = { easy: "Easy", medium: "Some prep", hard: "Hard" };
type TrendLasts = "days" | "weeks" | "season" | "lasting";
type TrendEffort = "easy" | "medium" | "hard";

export const PULSE_AREAS = ["sales", "menu", "stock", "waste", "checklists", "team", "equipment", "other"] as const;

/** What the pulse check returns. */
export const pulseReportSchema = z.object({
  headline: z.string().describe("One sentence on how the shop looks overall."),
  mood: z.enum(["calm", "watch", "act"]),
  findings: z
    .array(
      z.object({
        title: z.string(),
        area: z.enum(PULSE_AREAS),
        severity: z.enum(["note", "watch", "act"]),
        detail: z.string().describe("What the numbers show, citing them."),
        suggestion: z.string().describe("One small, concrete next step."),
      }),
    )
    .describe("Up to six findings, most important first."),
});
export type PulseReport = z.infer<typeof pulseReportSchema>;
export type PulseFinding = PulseReport["findings"][number];

/** Reads stored report data back, tolerating old or partial rows. */
export function readTrendReport(raw: unknown): TrendReport | null {
  const r = trendReportSchema.safeParse(raw);
  return r.success ? r.data : null;
}
export function readPulseReport(raw: unknown): PulseReport | null {
  const r = pulseReportSchema.safeParse(raw);
  return r.success ? r.data : null;
}
