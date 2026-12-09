import { z } from "zod";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { emailsLeftThisMonth, resolveRecipients } from "@/lib/campaigns";
import { audienceSchema } from "@/lib/segments";

/** How many people an audience reaches right now, and how many emails the plan has left. */
export const POST = route(async (req) => {
  const { store } = await apiStore();
  const { audience } = await parseBody(req, z.object({ audience: audienceSchema }));
  const [recipients, left] = await Promise.all([resolveRecipients(store.id, audience), emailsLeftThisMonth(store)]);
  return ok({ count: recipients.length, left });
});
