import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/jwt";

const RESERVED_ROOT_SEGMENTS = new Set([
  "login",
  "onboarding",
  "super-admin",
  "api",
  "_next",
  "favicon.ico",
]);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Preparação White-Label para Domínio Próprio (Custom Domain)
  const host = request.headers.get("host") || "";
  const appDomain = process.env.NEXT_PUBLIC_APP_DOMAIN || "localhost:3000";
  const requestHeaders = new Headers(request.headers);
  if (host && !host.includes("localhost") && host !== appDomain) {
    requestHeaders.set("x-tenant-custom-domain", host);
  }

  // 1. Proteção Global: /super-admin
  if (pathname.startsWith("/super-admin")) {
    if (!session || session.role !== "SUPER_ADMIN") {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("error", "super_admin_required");
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  // 2. Rotas de Tenant: /[slug]/admin e /[slug]/barbeiro
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length >= 2 && !RESERVED_ROOT_SEGMENTS.has(segments[0])) {
    const slug = segments[0];
    const subroute = segments[1];

    if (subroute === "admin") {
      if (!session) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("slug", slug);
        loginUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(loginUrl);
      }

      const allowed =
        session.role === "SUPER_ADMIN" ||
        (session.role === "TENANT_ADMIN" && session.tenantSlug === slug);

      if (!allowed) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("error", "cross_tenant_denied");
        loginUrl.searchParams.set("slug", slug);
        return NextResponse.redirect(loginUrl);
      }
    }

    if (subroute === "barbeiro") {
      if (!session) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("slug", slug);
        loginUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(loginUrl);
      }

      const allowed =
        session.role === "SUPER_ADMIN" ||
        ((session.role === "BARBER" || session.role === "TENANT_ADMIN") &&
          session.tenantSlug === slug);

      if (!allowed) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("error", "barber_access_denied");
        loginUrl.searchParams.set("slug", slug);
        return NextResponse.redirect(loginUrl);
      }
    }
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
