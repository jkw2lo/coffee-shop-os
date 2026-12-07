import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { pulsePrompt, trendPrompt, type TrendContext } from "./prompts";
import { pulseReportSchema, trendReportSchema, type PulseReport, type TrendReport } from "./schemas";

export const AI_MODEL = "claude-opus-5-5";

/**
 * Every request opts into server-side fallbacks: if the model declines, the
 * API retries on Anthropic's recommended fallback model in the same call.
 */
const FALLBACK: { betas: Anthropic.Beta.AnthropicBeta[]; fallbacks: "default" } = {
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default",
};

export type AiResult<T> = { ok: true; data: T; sources: { title: string; url: string }[]; model: string } | { ok: false; error: string };

function friendlyError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    return "The API key didn't work. Check it in Settings → AI helper.";
  }
  if (e instanceof Anthropic.RateLimitError) return "Claude is busy right now. Try again in a minute.";
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach Claude. Check the internet connection.";
  if (e instanceof Anthropic.APIError && e.status === 400 && /credit|billing/i.test(e.message)) {
    return "Your Anthropic account is out of credit.";
  }
  console.error("AI helper error", e);
  return "Something went wrong asking Claude. Try again later.";
}

/** Researches current café trends on the web, then shapes them into ideas. */
export async function runTrendScan(apiKey: string, ctx: TrendContext, timezone: string): Promise<AiResult<TrendReport>> {
  const client = new Anthropic({ apiKey });
  try {
    // 1. Research with web search. Citations come back on the text blocks.
    const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: trendPrompt(ctx) }];
    let research: Anthropic.Beta.BetaMessage | null = null;
    for (let turn = 0; turn < 4; turn++) {
      research = await client.beta.messages.create({
        ...FALLBACK,
        model: AI_MODEL,
        max_tokens: 12000,
        output_config: { effort: "medium" },
        tools: [
          {
            type: "web_search_20260209",
            name: "web_search",
            max_uses: 6,
            user_location: { type: "approximate", timezone, ...(ctx.area ? { city: ctx.area } : {}) },
          },
        ],
        messages,
      });
      if (research.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: research.content });
    }
    if (!research || research.stop_reason === "refusal") return { ok: false, error: "Claude couldn't help with this one." };

    const sources = new Map<string, string>();
    let notes = "";
    for (const block of research.content) {
      if (block.type !== "text") continue;
      notes += block.text;
      for (const c of block.citations ?? []) {
        if (c.type === "web_search_result_location" && !sources.has(c.url)) sources.set(c.url, c.title ?? c.url);
      }
    }

    // 2. Shape the research into structured ideas.
    const shaped = await client.beta.messages.parse({
      ...FALLBACK,
      model: AI_MODEL,
      max_tokens: 8000,
      output_config: { effort: "low", format: betaZodOutputFormat(trendReportSchema) },
      messages: [
        {
          role: "user",
          content: `Turn these research notes into 3 to 5 trend ideas for this shop. Only use what the notes support.\n\nShop details:\n${trendPrompt(ctx)}\n\nResearch notes:\n${notes}`,
        },
      ],
    });
    if (shaped.stop_reason === "refusal" || !shaped.parsed_output) return { ok: false, error: "Claude couldn't turn the research into ideas. Try again." };
    return {
      ok: true,
      data: shaped.parsed_output,
      sources: [...sources].slice(0, 12).map(([url, title]) => ({ url, title })),
      model: shaped.model,
    };
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
}

/** Reads the shop snapshot and looks for what rule-based checks miss. */
export async function runPulseCheck(apiKey: string, snapshot: object, locale?: string): Promise<AiResult<PulseReport>> {
  const client = new Anthropic({ apiKey });
  try {
    const res = await client.beta.messages.parse({
      ...FALLBACK,
      model: AI_MODEL,
      max_tokens: 16000,
      output_config: { effort: "high", format: betaZodOutputFormat(pulseReportSchema) },
      messages: [{ role: "user", content: pulsePrompt(snapshot, locale) }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return { ok: false, error: "Claude couldn't finish the pulse check. Try again." };
    return { ok: true, data: res.parsed_output, sources: [], model: res.model };
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
}
