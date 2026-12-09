import "server-only";
import type { LegalKind } from "@prisma/client";
import { cache } from "react";
import { db } from "./db";
import { DEFAULT_PRIVACY, DEFAULT_TERMS } from "@/content/legal";

export type LegalDoc = { kind: LegalKind; version: number; title: string; body: string; changeNote: string | null; publishedAt: Date | null };

export const LEGAL_META: Record<LegalKind, { title: string; path: string; fallback: string }> = {
  PRIVACY: { title: "Privacy Policy", path: "/privacy", fallback: DEFAULT_PRIVACY },
  TERMS: { title: "Terms and Conditions", path: "/terms", fallback: DEFAULT_TERMS },
};

/** Version 1 is the built-in text; published versions start at 2. */
function builtIn(kind: LegalKind): LegalDoc {
  return { kind, version: 1, title: LEGAL_META[kind].title, body: LEGAL_META[kind].fallback, changeNote: "First version", publishedAt: null };
}

export const currentLegal = cache(async (kind: LegalKind): Promise<LegalDoc> => {
  const d = await db.legalDocument.findFirst({ where: { kind }, orderBy: { version: "desc" } });
  return d ? { ...d, publishedAt: d.createdAt } : builtIn(kind);
});

export async function legalVersion(kind: LegalKind, version: number): Promise<LegalDoc | null> {
  if (version === 1) {
    const stored = await db.legalDocument.findUnique({ where: { kind_version: { kind, version: 1 } } });
    return stored ? { ...stored, publishedAt: stored.createdAt } : builtIn(kind);
  }
  const d = await db.legalDocument.findUnique({ where: { kind_version: { kind, version } } });
  return d ? { ...d, publishedAt: d.createdAt } : null;
}

export async function legalHistory(kind: LegalKind) {
  const rows = await db.legalDocument.findMany({ where: { kind }, orderBy: { version: "desc" }, select: { version: true, changeNote: true, createdAt: true } });
  const list = rows.map((r) => ({ version: r.version, changeNote: r.changeNote, publishedAt: r.createdAt as Date | null }));
  if (!rows.some((r) => r.version === 1)) list.push({ version: 1, changeNote: "First version", publishedAt: null });
  return list;
}

/** The versions a new account agrees to right now. */
export async function currentLegalVersions() {
  const [p, t] = await Promise.all([currentLegal("PRIVACY"), currentLegal("TERMS")]);
  return { privacyVersion: p.version, termsVersion: t.version };
}
