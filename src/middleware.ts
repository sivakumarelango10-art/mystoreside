import { NextResponse, type NextRequest } from "next/server";
import { checkLimit } from "@/lib/rate-limit-core";
import { redisEnabled } from "@/lib/redis";

/** Every API request from one IP shares this budget, across all instances. Route-level limits sit on top. */
// Empty or invalid values fall back to the default rather than blocking everything.
const GLOBAL_API_LIMIT = Number(process.env.RATE_LIMIT_GLOBAL_PER_MIN) || 600;
// Signed provider callbacks, the scheduler and health probes have their own protection.
const GLOBAL_EXEMPT = ["/api/webhooks", "/api/cron", "/api/health"];

const PROTECTED = ["/dashboard", "/admin", "/onboarding"];
const PLATFORM_SUBDOMAINS = new Set(["www", "app", "admin"]);

export async function middleware(req: NextRequest) {
  const url = req.nextUrl;
  // Only with Redis: an in-memory counter at the edge would be per-isolate and meaningless.
  if (url.pathname.startsWith("/api/") && redisEnabled() && !GLOBAL_EXEMPT.some((p) => url.pathname.startsWith(p))) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
    const r = await checkLimit(`global:${ip}`, GLOBAL_API_LIMIT, 60_000);
    if (!r.ok) {
      return NextResponse.json(
        { error: "Too many requests. Slow down and try again shortly." },
        { status: 429, headers: { "Retry-After": String(r.retryAfter), "RateLimit-Limit": String(r.limit), "RateLimit-Remaining": "0", "RateLimit-Reset": String(r.retryAfter) } },
      );
    }
  }
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
  const root = (process.env.ROOT_DOMAIN ?? "localhost:3000").toLowerCase();

  // <slug>.<root> -> /s/<slug>/...
  if (host !== root && host.endsWith(`.${root}`)) {
    const sub = host.slice(0, -(root.length + 1));
    if (sub && !sub.includes(".") && !PLATFORM_SUBDOMAINS.has(sub)) {
      const p = url.pathname;
      // Storehub's own legal pages are served as-is on every store domain (linked from checkout).
      const platform = p === "/privacy" || p === "/terms";
      if (!platform && !p.startsWith("/api") && !p.startsWith("/_next") && !p.startsWith("/uploads") && !p.startsWith(`/s/${sub}`)) {
        const rewritten = url.clone();
        rewritten.pathname = `/s/${sub}${p === "/" ? "" : p}`;
        return NextResponse.rewrite(rewritten);
      }
      return NextResponse.next();
    }
  }

  // Cheap gate only — every protected page and API also checks the session in the database.
  if (PROTECTED.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) {
    if (!req.cookies.get("sh_session")?.value) {
      const login = url.clone();
      login.pathname = "/login";
      login.search = `?next=${encodeURIComponent(url.pathname + url.search)}`;
      return NextResponse.redirect(login);
    }
  }

  // Tell server code which path is being served, for permission checks. Always overwritten here,
  // so a client can't forge it.
  const forwarded = new Headers(req.headers);
  forwarded.set("x-sh-path", url.pathname);
  return NextResponse.next({ request: { headers: forwarded } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
