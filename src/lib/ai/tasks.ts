import { z } from "zod";

/**
 * What the AI assistant can write. Each task has an input schema, a prompt, and a parser that turns
 * the model's plain-text answer into fields. Pure (no server imports) so it can be tested.
 */

const RULES = `Use simple, friendly Indian English. No emojis, no hashtags, no markdown.
Never invent facts the seller didn't give: no certifications, exact measurements, awards, origins or guarantees.`;

export const taskInput = z.discriminatedUnion("task", [
  z.object({
    task: z.literal("describe"),
    name: z.string().trim().min(2).max(120),
    category: z.string().trim().max(60).optional(),
    keywords: z.string().trim().max(300).optional(),
    tone: z.enum(["warm", "premium", "playful"]).default("warm"),
  }),
  z.object({
    task: z.literal("product_seo"),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(2000).optional(),
    category: z.string().trim().max(60).optional(),
    storeName: z.string().trim().max(80).optional(),
  }),
  z.object({
    task: z.literal("store_seo"),
    storeName: z.string().trim().min(1).max(80),
    about: z.string().trim().max(2000).optional(),
    categories: z.array(z.string().trim().max(60)).max(20).optional(),
  }),
  z.object({
    task: z.literal("campaign"),
    storeName: z.string().trim().min(1).max(80),
    brief: z.string().trim().min(5, "Say what the email is about").max(600),
    audience: z.string().trim().max(80).optional(),
  }),
]);
export type TaskInput = z.infer<typeof taskInput>;

export function buildPrompt(input: TaskInput): { system: string; prompt: string } {
  switch (input.task) {
    case "describe":
      return {
        system: `You write product descriptions for small Indian online sellers who share their store link on Instagram and WhatsApp.
Write 60-110 words of plain text: one short opening line that sells the feeling, then 3-4 short lines covering material, size or use, and care where it makes sense.
${RULES}
Return only the description.`,
        prompt: `Product: ${input.name}\nCategory: ${input.category || "not given"}\nSeller's notes: ${input.keywords || "none"}\nTone: ${input.tone}`,
      };
    case "product_seo":
      return {
        system: `You write search listings (the title and snippet shown on Google) for products in a small Indian online store.
Answer in exactly two lines:
TITLE: at most 60 characters, the product first, what a shopper would search for.
DESCRIPTION: at most 155 characters, one or two plain sentences that make someone click.
${RULES}`,
        prompt: `Store: ${input.storeName || "not given"}\nProduct: ${input.name}\nCategory: ${input.category || "not given"}\nDescription: ${input.description || "none"}`,
      };
    case "store_seo":
      return {
        system: `You write the search listing (the title and snippet shown on Google) for a small Indian online store's home page.
Answer in exactly two lines:
TITLE: at most 60 characters, the store name and what it sells.
DESCRIPTION: at most 155 characters, one or two plain sentences on what shoppers find there.
${RULES}`,
        prompt: `Store: ${input.storeName}\nAbout: ${input.about || "not given"}\nCategories: ${input.categories?.join(", ") || "not given"}`,
      };
    case "campaign":
      return {
        system: `You draft marketing emails for a small Indian online store, sent to people who subscribed to its newsletter.
Answer in this shape:
SUBJECT: at most 70 characters, specific, no clickbait, no ALL CAPS.
BODY:
then 60-140 words of plain text in short paragraphs separated by blank lines. Open with a friendly greeting, say what's new and why it matters, end with one clear next step. Don't add a sign-off, links or an unsubscribe line; those are added automatically.
${RULES}
Don't promise discounts, dates or stock levels unless the brief states them.`,
        prompt: `Store: ${input.storeName}\nWho it's going to: ${input.audience || "all subscribers"}\nWhat it's about: ${input.brief}`,
      };
  }
}

const clip = (s: string, n: number) => {
  const t = s.trim().replace(/^["']|["']$/g, "");
  if (t.length <= n) return t;
  const cut = t.slice(0, n + 1);
  const at = cut.lastIndexOf(" ");
  return (at > n * 0.6 ? cut.slice(0, at) : t.slice(0, n)).replace(/[\s,;:-]+$/, "");
};

/** Turns the model's answer into fields. Throws if the answer doesn't have the expected shape. */
export function parseResult(task: TaskInput["task"], text: string): Record<string, string> {
  const t = text.replace(/\r/g, "").trim();
  if (task === "describe") return { description: t.replace(/^\*\*|\*\*$/g, "") };
  if (task === "campaign") {
    const m = t.match(/SUBJECT:\s*(.+)\n+\s*BODY:\s*\n?([\s\S]+)/i);
    if (!m) throw new Error("Unexpected answer shape");
    return { subject: clip(m[1]!, 120), body: m[2]!.trim() };
  }
  const title = t.match(/TITLE:\s*(.+)/i)?.[1];
  const description = t.match(/DESCRIPTION:\s*([\s\S]+)/i)?.[1];
  if (!title || !description) throw new Error("Unexpected answer shape");
  return { title: clip(title, 70), description: clip(description.split("\n")[0]!, 170) };
}
