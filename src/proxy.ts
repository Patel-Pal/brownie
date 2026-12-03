import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifyAccessToken } from "@/lib/auth";
import { canAccessDashboardPath, getRoleHomePath } from "@/lib/permissions";

const PROTECTED_PREFIXES = ["/admin", "/waiter", "/chef", "/receipts"];
const AUTH_PAGES = ["/login", "/forgot-password"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? await verifyAccessToken(token) : null;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected) {
    if (!payload) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (!canAccessDashboardPath(payload.role, pathname)) {
      const homeUrl = new URL(getRoleHomePath(payload.role), request.url);
      return NextResponse.redirect(homeUrl);
    }
  }

  const isAuthPage = AUTH_PAGES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isAuthPage && payload) {
    const homeUrl = new URL(getRoleHomePath(payload.role), request.url);
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/waiter/:path*",
    "/chef/:path*",
    "/receipts/:path*",
    "/login",
    "/forgot-password",
  ],
};
