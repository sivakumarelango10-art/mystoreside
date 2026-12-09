import { NextResponse } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";
import { Prisma } from "@prisma/client";
import { log } from "./log";

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Wraps a route handler: same-origin check for mutations + uniform error JSON. */
export function route<C = { params: Promise<Record<string, string>> }>(
  handler: Handler<C>,
  opts: { public?: boolean } = {},
): Handler<C> {
  return async (req, ctx) => {
    try {
      if (!opts.public && !["GET", "HEAD", "OPTIONS"].includes(req.method)) assertSameOrigin(req);
      return await handler(req, ctx);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export function errorResponse(err: unknown) {
  if (err instanceof ApiError) {
    // Rate-limit errors carry Retry-After and limit headers (RateLimitError, duck-typed to avoid an import cycle).
    const rl = err as ApiError & { limit?: number; retryAfter?: number };
    const headers = err.status === 429 && rl.retryAfter ? { "Retry-After": String(rl.retryAfter), "RateLimit-Limit": String(rl.limit ?? ""), "RateLimit-Remaining": "0", "RateLimit-Reset": String(rl.retryAfter) } : undefined;
    return NextResponse.json({ error: err.message, details: err.details }, { status: err.status, headers });
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    const field = first?.path.join(".");
    return NextResponse.json(
      // Our schemas carry human messages; only Zod's generic ones need the field name for context.
      { error: first ? (field && /^(Required|Invalid|Expected|String must|Number must|Array must)/.test(first.message) ? `${field}: ${first.message}` : first.message) : "Invalid input", details: err.flatten() },
      { status: 400 },
    );
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return NextResponse.json({ error: "That value is already taken." }, { status: 409 });
    if (err.code === "P2025") return NextResponse.json({ error: "Not found." }, { status: 404 });
    if (err.code === "P2034") return NextResponse.json({ error: "Lots of people are checking out right now. Please try again." }, { status: 409 });
  }
  log("error", "unhandled api error", { err });
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients; cookies are SameSite=Lax anyway
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    const o = new URL(origin);
    const sameHost = o.host === host;
    // storefront subdomains of the root domain post to the same app
    const root = process.env.ROOT_DOMAIN ?? "localhost:3000";
    const sameRoot = o.host === root || o.host.endsWith(`.${root}`);
    if (!sameHost && !sameRoot) throw new Error();
  } catch {
    throw new ApiError(403, "Cross-origin request blocked.");
  }
}

export async function parseBody<S extends ZodTypeAny>(req: Request, schema: S): Promise<z.infer<S>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "Invalid JSON body.");
  }
  return schema.parse(json);
}

export function clientIp(req: Request) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}
