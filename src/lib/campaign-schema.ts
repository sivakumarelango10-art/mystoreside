import { z } from "zod";
import { audienceSchema } from "./segments";

export const campaignSchema = z.object({
  subject: z.string().trim().min(3, "Write a subject line").max(120),
  body: z.string().trim().min(20, "Write a little more").max(10_000),
  audience: audienceSchema,
});
