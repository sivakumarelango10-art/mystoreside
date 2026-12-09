import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { themeSchema } from "@/lib/theme/schema";

/** Publishes the given theme (the builder sends its current state, so nothing unsaved is lost). */
export const POST = route(async (req) => {
  const { store } = await apiStore();
  const { theme } = await parseBody(req, z.object({ theme: themeSchema }));
  // stored whole; the storefront applies plan limits when it renders (see enforcePlan)
  const clean = theme;
  const now = new Date();
  await db.store.update({
    where: { id: store.id },
    data: {
      themeDraft: clean,
      themePublished: clean,
      themePublishedAt: now,
      // keep the older appearance fields in step for emails, invoices and the dashboard
      themeColor: clean.colors.primary,
      accentColor: clean.colors.accent,
      announcement: clean.announcement.enabled ? clean.announcement.text || null : null,
    },
  });
  // Keep a version for rollback, then trim history to the most recent 30.
  await db.themeVersion.create({ data: { storeId: store.id, theme: clean, template: clean.template, sectionCount: clean.sections.length } });
  const stale = await db.themeVersion.findMany({ where: { storeId: store.id }, orderBy: { createdAt: "desc" }, skip: 30, select: { id: true } });
  if (stale.length) await db.themeVersion.deleteMany({ where: { id: { in: stale.map((v) => v.id) } } });
  return ok({ publishedAt: now });
});
