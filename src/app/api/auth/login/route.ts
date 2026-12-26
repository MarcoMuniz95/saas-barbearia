import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { withSuperAdminContext } from "@/lib/db/tenant-context";
import { users, tenants } from "@/lib/db/schema";
import { verifyPassword } from "@/lib/auth/password";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().email("Informe um e-mail válido."),
  password: z.string().min(4, "A senha deve ter pelo menos 4 caracteres."),
  next: z.string().optional().default(""),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { email, password, next } = parsed.data;

    const match = await withSuperAdminContext(async (tx) => {
      const [user] = await tx
        .select()
        .from(users)
        .where(eq(users.email, email.toLowerCase().trim()))
        .limit(1);

      if (!user || !user.active) return null;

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
      return NextResponse.json(
        { error: "E-mail ou senha incorretos." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, match.user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "E-mail ou senha incorretos." },
        { status: 401 }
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

    let redirectTo = "/";
    const safeNext =
      next.startsWith("/") && !next.startsWith("//") ? next : "";

    if (match.user.role === "SUPER_ADMIN") {
      redirectTo = safeNext || "/super-admin";
    } else if (match.user.role === "TENANT_ADMIN" && match.tenantSlug) {
      redirectTo =
        safeNext && safeNext.startsWith(`/${match.tenantSlug}/`)
          ? safeNext
          : `/${match.tenantSlug}/admin`;
    } else if (match.user.role === "BARBER" && match.tenantSlug) {
      redirectTo =
        safeNext && safeNext.startsWith(`/${match.tenantSlug}/barbeiro`)
          ? safeNext
          : `/${match.tenantSlug}/barbeiro`;
    } else if (match.user.role === "CLIENT" && match.tenantSlug) {
      redirectTo =
        safeNext && safeNext.startsWith(`/${match.tenantSlug}`)
          ? safeNext
          : `/${match.tenantSlug}/minha-conta`;
    }

    const response = NextResponse.json({ ok: true, redirectTo });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    console.error("Erro no login:", error);
    return NextResponse.json(
      { error: "Erro interno ao autenticar." },
      { status: 500 }
    );
  }
}
