import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { themeSchema } from "@/lib/theme/schema";
import { resolveTheme } from "@/lib/theme/server";

/** The builder's working copy and the live theme. */
export const GET = route(async () => {
  const { store } = await apiStore();
  const [draft, published] = await Promise.all([resolveTheme(store, "draft"), resolveTheme(store, "published")]);
  return ok({ draft, published, publishedAt: store.themePublishedAt, hasUnpublished: store.themeDraft != null && JSON.stringify(store.themeDraft) !== JSON.stringify(store.themePublished) });
});

/**
 * Saves the draft. Buyers keep seeing the published theme until the merchant publishes.
 * Paid-only parts (countdowns, pop-up, custom CSS) are kept so the merchant can set them up
 * before upgrading; the storefront drops them at render time for plans without them.
 */
export const PUT = route(async (req) => {
  const { store } = await apiStore();
  const { theme } = await parseBody(req, z.object({ theme: themeSchema }));
  await db.store.update({ where: { id: store.id }, data: { themeDraft: theme } });
  return ok({ saved: true, theme });
});

/** Throws away unpublished changes. */
export const DELETE = route(async () => {
  const { store } = await apiStore();
  // a store that never published goes back to having no draft (Prisma ignores `undefined`, so clear it explicitly)
  await db.store.update({ where: { id: store.id }, data: { themeDraft: store.themePublished ?? Prisma.DbNull } });
  const theme = await resolveTheme({ ...store, themeDraft: store.themePublished }, "draft");
  return ok({ theme });
});
