import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { themeSchema } from "@/lib/theme/schema";
import { enforcePlan, resolveTheme } from "@/lib/theme/server";

/** The builder's working copy and the live theme. */
export const GET = route(async () => {
  const { store } = await apiStore();
  const [draft, published] = await Promise.all([resolveTheme(store, "draft"), resolveTheme(store, "published")]);
  return ok({ draft, published, publishedAt: store.themePublishedAt, hasUnpublished: store.themeDraft != null && JSON.stringify(store.themeDraft) !== JSON.stringify(store.themePublished) });
});

/** Saves the draft. Buyers keep seeing the published theme until the merchant publishes. */
export const PUT = route(async (req) => {
  const { store } = await apiStore();
  const { theme } = await parseBody(req, z.object({ theme: themeSchema }));
  const clean = enforcePlan(theme, store);
  await db.store.update({ where: { id: store.id }, data: { themeDraft: clean } });
  return ok({ saved: true, theme: clean });
});

/** Throws away unpublished changes. */
export const DELETE = route(async () => {
  const { store } = await apiStore();
  await db.store.update({ where: { id: store.id }, data: { themeDraft: store.themePublished ?? undefined } });
  const theme = await resolveTheme({ ...store, themeDraft: store.themePublished }, "draft");
  return ok({ theme });
});
