import { db } from "@/lib/db";
import { ApiError, ok, route } from "@/lib/api";
import { checkUnsubToken } from "@/lib/campaigns";

type Ctx = { params: Promise<{ slug: string }> };

/**
 * One-click unsubscribe. Accepts the form post from our page and the RFC 8058 post that mail apps send
 * (which comes from the mail provider, not our site, so this route skips the same-origin check).
 */
export async function POST(req: Request, { params }: Ctx) {
  try {
    const { slug } = await params;
    const url = new URL(req.url);
    let s = url.searchParams.get("s") ?? "";
    let t = url.searchParams.get("t") ?? "";
    if (!s && req.headers.get("content-type")?.includes("json")) ({ s = "", t = "" } = await req.json().catch(() => ({})));
    if (!s || !checkUnsubToken(s, t)) throw new ApiError(400, "This unsubscribe link isn't valid.");
    await db.subscriber.updateMany({ where: { id: s, store: { slug }, unsubscribedAt: null }, data: { unsubscribedAt: new Date() } });
    return Response.json({ ok: true });
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 500;
    return Response.json({ error: e instanceof ApiError ? e.message : "Something went wrong" }, { status });
  }
}
