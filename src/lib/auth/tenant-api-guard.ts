import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { getTenantBySlug } from "@/lib/tenants/queries";

export async function authorizeTenantAdminApi(slug: string) {
  const session = await getServerSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: "Não autenticado." }, { status: 401 }),
    };
  }

  const isAllowed =
    session.role === "SUPER_ADMIN" ||
    (session.role === "TENANT_ADMIN" && session.tenantSlug === slug);

  if (!isAllowed) {
    return {
      error: NextResponse.json(
        { error: "Sem permissão para gerenciar esta barbearia." },
        { status: 403 }
      ),
    };
  }

  const resolved = await getTenantBySlug(slug);
  if (!resolved || !resolved.settings) {
    return {
      error: NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      ),
    };
  }

  return {
    session,
    tenant: resolved.tenant,
    plan: resolved.plan,
    settings: resolved.settings,
  };
}
