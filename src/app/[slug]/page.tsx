import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Scissors,
  MapPin,
  Instagram,
  Crown,
  ShoppingBag,
  User,
  MessageCircle,
  Sparkles,
  Award,
} from "lucide-react";
import {
  getTenantBySlug,
  getTenantStorefrontData,
} from "@/lib/tenants/queries";
import {
  formatCurrencyBRL,
  formatWhatsAppBR,
  toWhatsAppLink,
} from "@/lib/formatters/br";
import { BookingWizard } from "@/components/booking/booking-wizard";

export const dynamic = "force-dynamic";

export default async function TenantPublicStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resolved = await getTenantBySlug(slug);
  if (!resolved || !resolved.settings) {
    notFound();
  }

  const { tenant, settings, plan } = resolved;
  const storefront = await getTenantStorefrontData(tenant.id);

  return (
    <div className="min-h-screen pb-24">
      {/* Top App Bar Mobile-First */}
      <header className="sticky top-0 z-30 border-b border-wl-border bg-wl-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            {settings.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logoUrl}
                alt={tenant.name}
                className="h-10 w-10 rounded-2xl object-cover shadow"
              />
            ) : (
              <div
                className="flex h-10 w-10 items-center justify-center rounded-2xl font-heading text-lg font-bold shadow"
                style={{
                  backgroundColor: "var(--wl-primary)",
                  color: "var(--wl-primary-fg)",
                }}
              >
                {tenant.name.slice(0, 1)}
              </div>
            )}
            <div>
              <h1 className="font-heading text-base font-bold leading-tight sm:text-lg">
                {tenant.name}
              </h1>
              <p className="text-[11px] text-wl-muted">
                Agendamento 24h • Grade {settings.slotIntervalMin} min
              </p>
            </div>
          </div>

          <Link
            href={`/${tenant.slug}/minha-conta`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-wl-border bg-wl-bg px-3 py-2 text-xs font-semibold transition hover:opacity-80"
          >
            <User className="h-3.5 w-3.5" style={{ color: "var(--wl-primary)" }} />
            Minha Conta
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-5">
        {/* Hero Card White-Label (com suporte a Banner de Capa) */}
        <section className="relative overflow-hidden rounded-3xl border border-wl-border bg-wl-surface shadow-lg">
          {settings.bannerUrl && (
            <div className="h-36 w-full overflow-hidden sm:h-44">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.bannerUrl}
                alt={`Capa ${tenant.name}`}
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <div className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold"
                style={{
                  backgroundColor: "var(--wl-primary)",
                  color: "var(--wl-primary-fg)",
                }}
              >
                <Sparkles className="h-3 w-3" />
                Atendimento sem espera
              </span>
              {settings.onlineDiscountPercent > 0 && (
                <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-500">
                  -{settings.onlineDiscountPercent}% no Pix Online
                </span>
              )}
              {settings.instagram && (
                <span className="inline-flex items-center gap-1 rounded-full border border-wl-border px-2.5 py-1 text-[11px] text-wl-muted">
                  <Instagram className="h-3 w-3" />
                  {settings.instagram}
                </span>
              )}
            </div>

            <h2 className="mt-3.5 font-heading text-2xl font-bold leading-snug sm:text-3xl">
              {settings.slogan || `Bem-vindo à ${tenant.name}`}
            </h2>

            {settings.address && (
              <div className="mt-3 text-xs text-wl-muted">
                <a
                  href={settings.googleMapsUrl || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                >
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: "var(--wl-primary)" }}
                  />
                  <span>{settings.address}</span>
                </a>
              </div>
            )}
          </div>
        </section>

        {/* WIZARD MOBILE-FIRST EM 4 PASSOS */}
        <section className="mt-6">
          <BookingWizard
            slug={tenant.slug}
            tenantName={tenant.name}
            services={storefront.services}
            barbers={storefront.barbers}
            products={storefront.products}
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
            }}
          />
        </section>

        {/* Equipe de Barbeiros */}
        <section className="mt-8">
          <h3 className="mb-3 font-heading text-lg font-bold">
            Nossos Profissionais ({storefront.barbers.length})
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {storefront.barbers.map((barber) => (
              <div
                key={barber.id}
                className="rounded-2xl border border-wl-border bg-wl-surface p-4"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold"
                    style={{
                      backgroundColor: "var(--wl-primary)",
                      color: "var(--wl-primary-fg)",
                    }}
                  >
                    <Scissors className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold">{barber.name}</p>
                    <p className="text-xs text-wl-muted">{barber.specialty}</p>
                  </div>
                </div>
                {barber.bio && (
                  <p className="mt-2.5 text-xs text-wl-muted">{barber.bio}</p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Clube de Assinatura */}
        {settings.showSubscriptionClub &&
          plan.features.subscriptionClub &&
          storefront.clubPlans.length > 0 && (
            <section className="mt-8">
              <div className="mb-3 flex items-center gap-2">
                <Crown
                  className="h-5 w-5"
                  style={{ color: "var(--wl-primary)" }}
                />
                <h3 className="font-heading text-lg font-bold">
                  Clube de Assinatura
                </h3>
              </div>

              <div className="grid gap-3">
                {storefront.clubPlans.map((club) => (
                  <div
                    key={club.id}
                    className="rounded-2xl border border-wl-border bg-wl-surface p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-heading text-base font-bold">
                          {club.name}
                        </h4>
                        <p className="mt-0.5 text-xs text-wl-muted">
                          {club.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className="text-lg font-extrabold"
                          style={{ color: "var(--wl-primary)" }}
                        >
                          {formatCurrencyBRL(club.priceCents)}
                        </p>
                        <p className="text-[10px] text-wl-muted">/mês</p>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1 text-xs text-wl-muted">
                      {club.benefits.map((b) => (
                        <li key={b}>• {b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

        {/* Destaque Cartão Fidelidade Digital */}
        {settings.showLoyaltyCard && (
          <section className="mt-8 rounded-2xl border border-wl-border bg-wl-surface p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Award
                  className="h-7 w-7 shrink-0"
                  style={{ color: "var(--wl-primary)" }}
                />
                <div>
                  <h3 className="font-heading text-sm font-bold">
                    Programa Cartão Fidelidade Digital
                  </h3>
                  <p className="text-xs text-wl-muted">
                    Acumule 10 selos nas suas visitas e ganhe 1 corte cortesia!
                  </p>
                </div>
              </div>
              <Link
                href={`/${tenant.slug}/minha-conta`}
                className="shrink-0 rounded-xl border border-wl-border bg-wl-bg px-3 py-2 text-xs font-bold hover:opacity-80"
              >
                Ver Selos
              </Link>
            </div>
          </section>
        )}

        {/* Produtos da Vitrine */}
        {settings.showProducts && storefront.products.length > 0 && (
          <section className="mt-8">
            <div className="mb-3 flex items-center gap-2">
              <ShoppingBag
                className="h-4 w-4"
                style={{ color: "var(--wl-primary)" }}
              />
              <h3 className="font-heading text-lg font-bold">
                Produtos em Loja
              </h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {storefront.products.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between rounded-2xl border border-wl-border bg-wl-surface p-4"
                >
                  <div>
                    <p className="text-sm font-bold">{prod.name}</p>
                    <p className="mt-0.5 text-xs text-wl-muted">
                      {prod.description}
                    </p>
                  </div>
                  <span
                    className="ml-3 shrink-0 text-sm font-extrabold"
                    style={{ color: "var(--wl-primary)" }}
                  >
                    {formatCurrencyBRL(prod.priceCents)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Rodapé discreto */}
        <footer className="mt-12 border-t border-wl-border pt-6 text-center text-xs text-wl-muted">
          <p>
            {tenant.name} • WhatsApp {formatWhatsAppBR(settings.whatsapp)}
          </p>
          {!plan.features.hideSaasBranding && (
            <p className="mt-1 opacity-75">
              Tecnologia <Link href="/" className="underline">barberGESTOR</Link>
            </p>
          )}
        </footer>
      </main>

      {/* Botão Flutuante de WhatsApp */}
      {settings.whatsapp && (
        <a
          href={toWhatsAppLink(
            settings.whatsapp,
            `Olá! Vim pela página da ${tenant.name} e gostaria de atendimento.`
          )}
          target="_blank"
          rel="noreferrer"
          aria-label="Falar no WhatsApp"
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-xs font-bold text-white shadow-xl transition hover:bg-emerald-600"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}
    </div>
  );
}
