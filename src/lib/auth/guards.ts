import { redirect } from "next/navigation";
import { getServerSession, type SessionPayload } from "./session";

export async function requireSuperAdmin(): Promise<SessionPayload> {
  const session = await getServerSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    redirect("/login?error=acesso_restrito_super_admin");
  }
  return session;
}

export async function requireTenantAdmin(slug: string): Promise<SessionPayload> {
  const session = await getServerSession();
  if (!session) {
    redirect(`/login?slug=${encodeURIComponent(slug)}&next=/${slug}/admin`);
  }
  const isSuper = session.role === "SUPER_ADMIN";
  const isMatchingAdmin =
    session.role === "TENANT_ADMIN" && session.tenantSlug === slug;

  if (!isSuper && !isMatchingAdmin) {
    redirect(`/login?error=isolamento_tenant_bloqueado&slug=${encodeURIComponent(slug)}`);
  }
  return session;
}

export async function requireBarberOrAdmin(slug: string): Promise<SessionPayload> {
  const session = await getServerSession();
  if (!session) {
    redirect(`/login?slug=${encodeURIComponent(slug)}&next=/${slug}/barbeiro`);
  }
  const isSuper = session.role === "SUPER_ADMIN";
  const isMatchingStaff =
    (session.role === "BARBER" || session.role === "TENANT_ADMIN") &&
    session.tenantSlug === slug;

  if (!isSuper && !isMatchingStaff) {
    redirect(`/login?error=isolamento_barbeiro_bloqueado&slug=${encodeURIComponent(slug)}`);
  }
  return session;
}
