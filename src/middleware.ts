import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/admin", "/onboarding"];
const PLATFORM_SUBDOMAINS = new Set(["www", "app", "admin"]);

export function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
  const root = (process.env.ROOT_DOMAIN ?? "localhost:3000").toLowerCase();

  // <slug>.<root> -> /s/<slug>/...
  if (host !== root && host.endsWith(`.${root}`)) {
    const sub = host.slice(0, -(root.length + 1));
    if (sub && !sub.includes(".") && !PLATFORM_SUBDOMAINS.has(sub)) {
      const p = url.pathname;
      if (!p.startsWith("/api") && !p.startsWith("/_next") && !p.startsWith("/uploads") && !p.startsWith(`/s/${sub}`)) {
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

  const res = NextResponse.next();
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
