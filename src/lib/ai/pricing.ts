/**
 * List prices in US dollars per million tokens, used to estimate what each AI call cost.
 * Estimates only: the provider's invoice is the source of truth. Thinking tokens bill as output.
 */
export const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  // Prompts here are far below Haiku 5.5's 100K-token higher-price tier.
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
};

/** Estimated cost in millionths of a dollar. Unknown models are priced like the dearest one we list. */
export function costMicroUsd(model: string, inputTokens: number, outputTokens: number) {
  const known = Object.entries(PRICES).find(([id]) => model === id || model.startsWith(`${id}-`))?.[1];
  const p = known ?? Object.values(PRICES).reduce((a, b) => (b.output > a.output ? b : a));
  return Math.round(inputTokens * p.input + outputTokens * p.output);
}

export const formatUsd = (micro: number) => `$${(micro / 1_000_000).toFixed(micro < 10_000 ? 4 : 2)}`;
