import { z } from "zod";
import { db } from "@/lib/db";
import { ok, parseBody, route } from "@/lib/api";
import { apiAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";

const schema = z.object({
  kind: z.enum(["PRIVACY", "TERMS"]),
  body: z.string().trim().min(200, "That's too short to be a policy").max(200_000),
  changeNote: z.string().trim().min(3, "Say briefly what changed").max(200),
});

/** Publishes a new version. Versions are never edited in place, so what users agreed to stays on record. */
export const POST = route(async (req) => {
  const admin = await apiAdmin();
  const { kind, body, changeNote } = await parseBody(req, schema);
  const title = kind === "PRIVACY" ? "Privacy Policy" : "Terms and Conditions";
  const doc = await db.$transaction(async (tx) => {
    const last = await tx.legalDocument.findFirst({ where: { kind }, orderBy: { version: "desc" }, select: { version: true } });
    // Version 1 is the built-in text, so the first published version is 2.
    const version = Math.max(last?.version ?? 1, 1) + 1;
    return tx.legalDocument.create({ data: { kind, version, title, body, changeNote, publishedBy: admin.email } });
  });
  await audit({ actorId: admin.id, actorEmail: admin.email, action: "legal.publish", target: `${kind}:v${doc.version}`, meta: { changeNote } });
  return ok({ version: doc.version });
});
