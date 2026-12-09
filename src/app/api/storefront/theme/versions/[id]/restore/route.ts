import { z } from "zod";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { parseTheme } from "@/lib/theme/schema";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Loads an older published version. By default it lands in the draft so the merchant can review it;
 * `publish: true` rolls the live store back straight away.
 */
export const POST = route<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const { store } = await apiStore();
  const { publish } = await parseBody(req, z.object({ publish: z.boolean().default(false) }));
  // Scoped to the caller's store so one merchant can never load another's version.
  const version = await db.themeVersion.findFirst({ where: { id, storeId: store.id } });
  if (!version) throw new ApiError(404, "That version no longer exists.");
  const theme = parseTheme(version.theme);
  if (!theme) throw new ApiError(422, "That version can't be loaded.");
  const now = new Date();
  await db.store.update({
    where: { id: store.id },
    data: publish
      ? {
          themeDraft: theme,
          themePublished: theme,
          themePublishedAt: now,
          themeColor: theme.colors.primary,
          accentColor: theme.colors.accent,
          announcement: theme.announcement.enabled ? theme.announcement.text || null : null,
        }
      : { themeDraft: theme },
  });
  if (publish) {
    await db.themeVersion.create({ data: { storeId: store.id, theme, template: theme.template, sectionCount: theme.sections.length, label: "Rolled back" } });
  }
  return ok({ theme, publishedAt: publish ? now : null });
});
