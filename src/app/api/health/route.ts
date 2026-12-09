import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Liveness: the process is up and serving. Deliberately touches nothing else. */
export function GET() {
  return NextResponse.json(
    { status: "ok", version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "dev", uptimeSeconds: Math.round(process.uptime()) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
