import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { withSuperAdminContext } from "@/lib/db/tenant-context";
import { users, tenants } from "@/lib/db/schema";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";

/**
 * Atalho de Login Rápido (Dev / Demo Mode) para alternar com 1 clique entre os 4 perfis
 * e entre as 2 barbearias (/barbearia-vintage e /corte-urbano).
 */
export async function POST(request: Request) {
  const isDemoAllowed =
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  if (!isDemoAllowed) {
    return NextResponse.json(
      { error: "Quick-switch desabilitado em produção." },
      { status: 403 }
    );
  }

  const formData = await request.formData();
  const email = String(formData.get("email") || "")
    .toLowerCase()
    .trim();
  const customRedirect = String(formData.get("redirectTo") || "").trim();

  if (!email) {
    return NextResponse.redirect(new URL("/login", request.url), 303);
  }

  const match = await withSuperAdminContext(async (tx) => {
    const [user] = await tx
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (!user) return null;

    let tenantSlug: string | null = null;
    if (user.tenantId) {
      const [tenant] = await tx
        .select()
        .from(tenants)
        .where(eq(tenants.id, user.tenantId))
        .limit(1);
      tenantSlug = tenant?.slug ?? null;
    }
    return { user, tenantSlug };
  });

  if (!match) {
    return NextResponse.redirect(
      new URL("/login?error=conta_demo_nao_encontrada", request.url),
      303
    );
  }

  const token = await signSessionToken({
    userId: match.user.id,
    name: match.user.name,
    email: match.user.email,
    role: match.user.role,
    tenantId: match.user.tenantId,
    tenantSlug: match.tenantSlug,
  });

  let destination = customRedirect || "/";
  if (!customRedirect) {
    if (match.user.role === "SUPER_ADMIN") {
      destination = "/super-admin";
    } else if (match.user.role === "TENANT_ADMIN" && match.tenantSlug) {
      destination = `/${match.tenantSlug}/admin`;
    } else if (match.user.role === "BARBER" && match.tenantSlug) {
      destination = `/${match.tenantSlug}/barbeiro`;
    } else if (match.user.role === "CLIENT" && match.tenantSlug) {
      destination = `/${match.tenantSlug}/minha-conta`;
    }
  }

  const response = NextResponse.redirect(new URL(destination, request.url), 303);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
