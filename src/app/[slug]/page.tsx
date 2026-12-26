import Link from "next/link";
import { notFound } from "next/navigation";
import { User, MessageCircle } from "lucide-react";
import {
  getTenantBySlug,
  getTenantStorefrontData,
} from "@/lib/tenants/queries";
import { formatWhatsAppBR, toWhatsAppLink } from "@/lib/formatters/br";
import { getShopLiveStatus } from "@/lib/theme/colors";
import { StorefrontShell } from "@/components/booking/storefront-shell";

export const dynamic = "force-dynamic";

export default async function TenantPublicStorefrontPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ barber?: string; services?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;

  const resolved = await getTenantBySlug(slug);
  if (!resolved || !resolved.settings) {
    notFound();
  }

  const { tenant, settings, plan } = resolved;
  const storefront = await getTenantStorefrontData(tenant.id);
  const liveStatus = getShopLiveStatus(settings.openingHours);

  const initialServiceIds = query.services
    ? query.services
        .split(",")
        .filter((id) => storefront.services.some((s) => s.id === id))
    : undefined;
  const initialBarberId =
    query.barber && storefront.barbers.some((b) => b.id === query.barber)
      ? query.barber
      : null;

  const canShowClub =
    settings.showSubscriptionClub &&
    plan.features.subscriptionClub &&
    storefront.clubPlans.length > 0;

  return (
    <div className="min-h-screen overflow-x-clip pb-28 lg:pb-16">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-wl-border bg-wl-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href={`/${tenant.slug}`} className="flex items-center gap-3">
            {settings.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logoUrl}
                alt={tenant.name}
                className="h-9 w-9 rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-wl-primary font-heading text-base font-bold text-wl-primary-fg">
                {tenant.name.slice(0, 1)}
              </div>
            )}
            <div>
              <span className="block font-heading text-sm font-semibold leading-tight sm:text-base">
                {tenant.name}
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-wl-muted">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    liveStatus.isOpen ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {liveStatus.isOpen ? "Aberto agora" : liveStatus.todayHours}
              </span>
            </div>
          </Link>

          <Link
            href={`/${tenant.slug}/minha-conta`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-wl-border bg-wl-surface px-3.5 text-xs font-semibold transition hover:border-wl-border-strong"
          >
            <User className="h-3.5 w-3.5 text-wl-primary" />
            <span>Minha Conta</span>
          </Link>
        </div>
      </header>

      <StorefrontShell
        slug={tenant.slug}
        tenantName={tenant.name}
        slogan={settings.slogan}
        bannerUrl={settings.bannerUrl}
        logoUrl={settings.logoUrl}
        liveStatus={liveStatus}
        services={storefront.services}
        barbers={storefront.barbers.map((b) => ({
          id: b.id,
          name: b.name,
          specialty: b.specialty,
          bio: b.bio,
          avatarUrl: b.avatarUrl,
          nextSlotLabel: storefront.nextSlotByBarber[b.id],
        }))}
        products={storefront.products.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          priceCents: p.priceCents,
          imageUrl: p.imageUrl,
        }))}
        clubPlans={storefront.clubPlans}
        canShowClub={canShowClub}
        initialBarberId={initialBarberId}
        initialServiceIds={initialServiceIds}
        settings={{
          slotIntervalMin: settings.slotIntervalMin,
          cancelPolicyHours: settings.cancelPolicyHours,
          requireFullRegistration: settings.requireFullRegistration,
          requireDeposit: settings.requireDeposit,
          depositPercent: settings.depositPercent,
          onlineDiscountPercent: settings.onlineDiscountPercent,
          noShowRetentionPercent: settings.noShowRetentionPercent,
          vipSlotEnabled: settings.vipSlotEnabled,
          vipSlotMarkupPercent: settings.vipSlotMarkupPercent,
          upsellEnabled: settings.upsellEnabled,
          showProducts: settings.showProducts,
          showSubscriptionClub: settings.showSubscriptionClub,
          showLoyaltyCard: settings.showLoyaltyCard,
          openingHours: settings.openingHours,
          address: settings.address,
          googleMapsUrl: settings.googleMapsUrl,
          whatsapp: settings.whatsapp,
          instagram: settings.instagram,
        }}
      />

      {/* Rodapé Discreto */}
      <footer className="mx-auto mt-8 max-w-6xl border-t border-wl-border px-4 pt-6 text-center text-xs text-wl-muted sm:px-6">
        <p>
          {tenant.name} · WhatsApp {formatWhatsAppBR(settings.whatsapp)}
        </p>
        {!plan.features.hideSaasBranding && (
          <p className="mt-1.5 opacity-75">
            Agendamento online por{" "}
            <Link href="/" className="underline underline-offset-4 hover:text-wl-text">
              barberGESTOR
            </Link>
          </p>
        )}
      </footer>

      {/* Botão WhatsApp posicionado sem colidir com a Sticky Summary Bar mobile */}
      {settings.whatsapp && (
        <a
          href={toWhatsAppLink(
            settings.whatsapp,
            `Olá! Vim pela página da ${tenant.name} e gostaria de tirar uma dúvida.`
          )}
          target="_blank"
          rel="noreferrer"
          aria-label="Falar no WhatsApp"
          className="fixed bottom-20 right-4 z-30 inline-flex h-11 items-center gap-2 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xl transition hover:bg-emerald-700 lg:bottom-6"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}
    </div>
  );
}
