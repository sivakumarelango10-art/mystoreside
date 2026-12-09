import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { processJobs } from "@/lib/queue";
import "@/lib/jobs";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** Queue sweeper, called by Vercel Cron (Authorization: Bearer $CRON_SECRET). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") return NextResponse.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  } else {
    const got = Buffer.from(req.headers.get("authorization") ?? "");
    const want = Buffer.from(`Bearer ${secret}`);
    if (got.length !== want.length || !timingSafeEqual(got, want)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const r = await processJobs({ max: 100, budgetMs: 50_000 });
  return NextResponse.json(r);
}
