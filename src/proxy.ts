import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/cookie";

// The app icons must load signed out: phones fetch them when adding to the home screen.
const PUBLIC_PATHS = ["/login", "/setup", "/icon", "/apple-icon"];

/**
 * Sends visitors without a session cookie to sign-in. This is only a quick
 * check; every page and action still verifies the session itself.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.includes(pathname) || request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.next();
  }
  const url = new URL("/login", request.url);
  if (pathname !== "/") url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except Next internals and files with an extension.
  matcher: ["/((?!_next/|favicon.ico|.*\\..*).*)"],
};
