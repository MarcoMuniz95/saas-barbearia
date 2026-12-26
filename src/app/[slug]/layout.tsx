import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AlertOctagon } from "lucide-react";
import { getTenantBySlug } from "@/lib/tenants/queries";
import { TenantThemeProvider } from "@/components/white-label/tenant-theme-provider";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await getTenantBySlug(slug);
  if (!resolved) {
    return { title: "Barbearia não encontrada" };
  }
  return {
    title: `${resolved.tenant.name} — Agendamento Online`,
    description:
      resolved.settings?.slogan ||
      `Agende seu horário online em ${resolved.tenant.name}`,
    ...(resolved.settings?.faviconUrl
      ? { icons: { icon: resolved.settings.faviconUrl } }
      : {}),
  };
}

export default async function TenantRootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resolved = await getTenantBySlug(slug);

  if (!resolved || !resolved.settings) {
    notFound();
  }

  const { tenant, settings } = resolved;

  if (tenant.status === "SUSPENDED") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-center text-white">
        <AlertOctagon className="h-12 w-12 text-red-400" />
        <h1 className="mt-4 text-2xl font-bold">{tenant.name} — Conta Suspensa</h1>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          Esta unidade encontra-se temporariamente indisponível para novos
          agendamentos online. Se você é o administrador, regularize sua assinatura.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/20"
        >
          Voltar ao BarberSaaS
        </Link>
      </div>
    );
  }

  return (
    <TenantThemeProvider
      theme={{
        themeMode: settings.themeMode,
        primaryColor: settings.primaryColor,
        secondaryColor: settings.secondaryColor,
        bgColor: settings.bgColor,
        surfaceColor: settings.surfaceColor,
        textColor: settings.textColor,
        fontPreset: settings.fontPreset,
      }}
    >
      {children}
    </TenantThemeProvider>
  );
}
