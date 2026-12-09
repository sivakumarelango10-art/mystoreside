import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { env } from "../env";

export type AiRequest = { system: string; prompt: string; maxTokens?: number };
export type AiResult = { text: string; model: string; inputTokens: number; outputTokens: number };

/** Why a provider failed, and whether the next provider in line should try. */
export class ProviderError extends Error {
  constructor(message: string, readonly fallThrough: boolean, readonly userMessage?: string) {
    super(message);
  }
}

export interface AiProvider {
  id: string;
  model: string;
  available(): boolean;
  generate(req: AiRequest): Promise<AiResult>;
}

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: env.anthropicKey, maxRetries: 1, timeout: 45_000 }));

/** Claude models through the Anthropic API. `serverFallback` lets the API re-run a declined request on its default fallback model. */
export function anthropicProvider(model: string, opts: { serverFallback?: boolean } = {}): AiProvider {
  return {
    id: `anthropic:${model}`,
    model,
    available: () => Boolean(env.anthropicKey),
    async generate({ system, prompt, maxTokens = 2000 }) {
      try {
        const res = await anthropic().beta.messages.create({
          model,
          max_tokens: maxTokens,
          ...(opts.serverFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
          output_config: { effort: "low" },
          system,
          messages: [{ role: "user", content: prompt }],
        });
        if (res.stop_reason === "refusal") throw new ProviderError("refusal", false, "We couldn't write this one. Try different notes.");
        let text = "";
        for (const block of res.content) if (block.type === "text") text += block.text;
        text = text.trim();
        if (!text) throw new ProviderError("empty response", true);
        if (res.stop_reason === "max_tokens") throw new ProviderError("cut off at max_tokens", true);
        return { text, model: res.model, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
      } catch (e) {
        if (e instanceof ProviderError) throw e;
        if (e instanceof Anthropic.APIError) {
          // Bad requests won't get better on another model; outages, overload and rate limits might.
          const fallThrough = e.status === undefined || e.status === 429 || e.status >= 500;
          throw new ProviderError(`${e.status ?? "network"}: ${e.message}`.slice(0, 300), fallThrough);
        }
        throw new ProviderError(String(e).slice(0, 300), true);
      }
    },
  };
}

/**
 * The chain tried in order. The primary writes best; the backup is cheaper and faster and keeps
 * writing working when the primary is down. Change models with AI_MODEL / AI_FALLBACK_MODEL
 * (set AI_FALLBACK_MODEL=none to turn the backup off). To add another vendor, implement AiProvider
 * and append it here.
 */
export function providerChain(): AiProvider[] {
  const primary = process.env.AI_MODEL || "claude-opus-5-5";
  const backup = process.env.AI_FALLBACK_MODEL || "claude-haiku-5-5";
  const chain = [anthropicProvider(primary, { serverFallback: /^claude-(opus|fable|sonnet)-5/.test(primary) })];
  if (backup !== "none" && backup !== primary) chain.push(anthropicProvider(backup));
  return chain.filter((p) => p.available());
}
