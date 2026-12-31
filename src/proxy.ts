import { NextResponse, type NextRequest } from "next/server";
import { clientIpFromHeaders } from "@/lib/client-ip";
import { consumeEdgeFormPost } from "@/lib/form-rate-limit";
import {
  getAppOrigin,
  getMarketingOrigin,
  isAppHost,
  isMarketingPath,
  isPortalPath,
  toInternalPortalPath,
} from "@/lib/portal/hosts";

const FORM_RATE_LIMIT_PATHS = [
  "/look",
  "/pre-quote-checklist",
  "/paid-look-intake",
  "/waitlist",
] as const;

function isFormRateLimitPath(pathname: string) {
  return FORM_RATE_LIMIT_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

const WAITLIST_API_PATH = "/api/job-intake-waitlist";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isWaitlistApiPost =
    request.method === "POST" && pathname === WAITLIST_API_PATH;
  const isServerActionFormPost =
    request.method === "POST" &&
    request.headers.get("next-action") &&
    isFormRateLimitPath(pathname);

  if (isWaitlistApiPost || isServerActionFormPost) {
    const ip = clientIpFromHeaders(request.headers);
    if (!consumeEdgeFormPost(ip)) {
      const body = isWaitlistApiPost ? "Too Many Requests" : null;
      return new NextResponse(body, {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          ...(isWaitlistApiPost
            ? { "Content-Type": "text/plain; charset=utf-8" }
            : {}),
        },
      });
    }
  }

  const host = request.headers.get("host") ?? "";
  const appHost = isAppHost(host);
  const { pathname, search } = request.nextUrl;
  const appOrigin = getAppOrigin();

  if (appHost && pathname === "/robots.txt") {
    return new NextResponse("User-agent: *\nDisallow: /\n", {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  if (appHost && pathname === "/sitemap.xml") {
    return new NextResponse(null, { status: 404 });
  }

  if (appHost && isMarketingPath(pathname) && pathname !== "/") {
    return NextResponse.redirect(new URL(pathname + search, getMarketingOrigin()));
  }

  if (!appHost && isPortalPath(pathname) && appOrigin) {
    return NextResponse.redirect(new URL(pathname + search, appOrigin));
  }

  if (appHost || isPortalPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = toInternalPortalPath(pathname);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-pathname", pathname + search);
    const response = NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    });
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};