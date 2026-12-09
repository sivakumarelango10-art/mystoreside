import { z } from "zod";

/** What a merchant can ask AI Studio for. Validated here, then translated to Higgsfield's input. */
const prompt = z.string().trim().min(3, "Describe what you want in a few words").max(1500);

export const studioRequest = z.discriminatedUnion("model", [
  z.object({
    model: z.literal("image"),
    prompt,
    aspect: z.enum(["1:1", "4:3", "3:4", "16:9", "9:16", "2:3", "3:2"]).default("1:1"),
    resolution: z.enum(["720p", "1080p"]).default("1080p"),
    count: z.union([z.literal(1), z.literal(4)]).default(1),
    enhance: z.boolean().default(true),
  }),
  z.object({
    model: z.literal("video"),
    prompt,
    duration: z.union([z.literal(5), z.literal(10), z.literal(15)]).default(5),
    resolution: z.enum(["720p", "1080p"]).default("720p"),
  }),
  z.object({
    model: z.literal("animate"),
    prompt,
    // Must be a picture already in this store's media library; checked server-side.
    imageUrl: z.string().trim().min(1).max(600),
    duration: z.union([z.literal(5), z.literal(10), z.literal(15)]).default(5),
    resolution: z.enum(["480p", "720p", "1080p"]).default("720p"),
  }),
]);
export type StudioRequest = z.infer<typeof studioRequest>;

export function toProviderInput(r: StudioRequest): Record<string, unknown> {
  switch (r.model) {
    case "image":
      return { prompt: r.prompt, aspect_ratio: r.aspect, resolution: r.resolution, batch_size: r.count, enhance_prompt: r.enhance };
    case "video":
      return { prompt: r.prompt, duration: r.duration, resolution: r.resolution };
    case "animate":
      return { prompt: r.prompt, image_url: r.imageUrl, duration: r.duration, resolution: r.resolution };
  }
}

export const formatUsd = (micros: number) => (micros === 0 ? "$0" : `$${(micros / 1_000_000).toFixed(micros < 100_000 ? 3 : 2)}`);
