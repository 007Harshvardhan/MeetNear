import { NextResponse, type NextRequest } from "next/server";
import { BACKEND_URL } from "@/lib/config";
import { isProtectedPath, SESSION_COOKIES } from "@/lib/routes";

function toLogin(req: NextRequest, clear = false) {
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search)}`;
  const res = NextResponse.redirect(url);
  if (clear) Object.values(SESSION_COOKIES).forEach((name) => res.cookies.delete(name));
  return res;
}

/**
 * Runs on every page request. Guards signed-in routes and keeps sessions alive everywhere
 * (so public pages also render the visitor's own view, e.g. "You're going"):
 *  - valid access cookie → continue;
 *  - only a refresh cookie (access token expired) → rotate it server-to-server, pass the new cookies to
 *    both the browser and this request's server components, continue;
 *  - nothing usable → /login?next=… .
 * This is a UX layer. The backend authorises every API call itself.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isProtected = isProtectedPath(pathname);

  const forward = new Headers(req.headers);
  forward.set("x-pathname", pathname + search);

  if (req.cookies.has(SESSION_COOKIES.access)) return NextResponse.next({ request: { headers: forward } });

  const refreshToken = req.cookies.get(SESSION_COOKIES.refresh)?.value;
  if (!refreshToken) return isProtected ? toLogin(req) : NextResponse.next({ request: { headers: forward } });

  const res = await fetch(`${BACKEND_URL}/api/v1/auth/refresh`, {
    method: "POST",
    headers: { cookie: `${SESSION_COOKIES.refresh}=${refreshToken}`, "user-agent": req.headers.get("user-agent") ?? "" },
    cache: "no-store",
  }).catch(() => null);

  if (!res || res.status !== 204) {
    if (isProtected) return toLogin(req, res !== null);
    // Public page: carry on signed out, and drop the dead cookies if the backend rejected them.
    const out = NextResponse.next({ request: { headers: forward } });
    if (res) Object.values(SESSION_COOKIES).forEach((name) => out.cookies.delete(name));
    return out;
  }

  const setCookies = res.headers.getSetCookie();
  const jar = new Map(req.cookies.getAll().map((c) => [c.name, c.value] as const));
  for (const sc of setCookies) {
    const pair = sc.split(";")[0] ?? "";
    const i = pair.indexOf("=");
    if (i > 0) jar.set(pair.slice(0, i), pair.slice(i + 1));
  }
  forward.set("cookie", [...jar].map(([k, v]) => `${k}=${v}`).join("; "));
  const out = NextResponse.next({ request: { headers: forward } });
  setCookies.forEach((sc) => out.headers.append("set-cookie", sc));
  return out;
}

export const config = {
  // Pages only: skip the API proxy, Next internals and static files.
  matcher: ["/((?!api/|_next/|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)"],
};
