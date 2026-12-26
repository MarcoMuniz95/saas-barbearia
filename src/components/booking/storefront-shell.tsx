"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  Crown,
  ShoppingBag,
  Users,
  MapPin,
  Clock,
  Instagram,
  Award,
  Check,
  ArrowUpRight,
  MessageCircle,
  Plus,
} from "lucide-react";
import {
  formatCurrencyBRL,
  formatWhatsAppBR,
  toWhatsAppLink,
} from "@/lib/formatters/br";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { BookingWizard } from "./booking-wizard";
import type {
  WizardService,
  WizardBarber,
  WizardProduct,
  WizardClubPlan,
  WizardSettings,
} from "./types";

const WEEKDAYS_ORDER = [
  { key: "monday", label: "Segunda-feira" },
  { key: "tuesday", label: "Terça-feira" },
  { key: "wednesday", label: "Quarta-feira" },
  { key: "thursday", label: "Quinta-feira" },
  { key: "friday", label: "Sexta-feira" },
  { key: "saturday", label: "Sábado" },
  { key: "sunday", label: "Domingo" },
];

type StorefrontTab = "agendar" | "clube" | "produtos" | "sobre";

export function StorefrontShell({
  slug,
  tenantName,
  slogan,
  bannerUrl,
  logoUrl,
  liveStatus,
  services,
  barbers,
  products,
  clubPlans,
  settings,
  canShowClub,
  initialBarberId,
  initialServiceIds,
}: {
  slug: string;
  tenantName: string;
  slogan: string;
  bannerUrl: string;
  logoUrl: string;
  liveStatus: { isOpen: boolean; label: string; todayHours: string };
  services: WizardService[];
  barbers: WizardBarber[];
  products: WizardProduct[];
  clubPlans: WizardClubPlan[];
  settings: WizardSettings;
  canShowClub: boolean;
  initialBarberId?: string | null;
  initialServiceIds?: string[];
}) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState<StorefrontTab>("agendar");
  const [selectedProductIds, setSelectedProductIds] = React.useState<string[]>(
    []
  );
  const [pickedBarberId, setPickedBarberId] = React.useState<string | null>(
    initialBarberId || null
  );

  function toggleProduct(id: string) {
    const prod = products.find((p) => p.id === id);
    setSelectedProductIds((prev) => {
      const exists = prev.includes(id);
      if (prod) {
        toast({
          title: exists
            ? `${prod.name} removido`
            : `${prod.name} adicionado à reserva`,
          description: exists
            ? "Produto removido do seu resumo."
            : "Retire no balcão no dia do seu atendimento.",
          type: "info",
        });
      }
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  }

  function handleBookWithBarber(barber: WizardBarber) {
    setPickedBarberId(barber.id);
    setActiveTab("agendar");
    toast({
      title: `${barber.name} selecionado`,
      description: "Escolha os serviços desejados para ver os horários dele.",
      type: "info",
    });
  }

  const tabs: Array<{
    id: StorefrontTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "agendar", label: "Agendar", icon: Calendar },
    ...(canShowClub
      ? [{ id: "clube" as const, label: "Clube", icon: Crown }]
      : []),
    ...(settings.showProducts && products.length > 0
      ? [
          {
            id: "produtos" as const,
            label: "Produtos",
            icon: ShoppingBag,
            badge: selectedProductIds.length || undefined,
          },
        ]
      : []),
    { id: "sobre", label: "Equipe & Unidade", icon: Users },
  ];

  return (
    <div>
      {/* HERO EDITORIAL FULL-BLEED */}
      <section className="relative overflow-hidden border-b border-wl-border">
        <div className="relative h-64 w-full sm:h-80 lg:h-[360px]">
          {bannerUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bannerUrl}
              alt={tenantName}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-wl-surface" />
          )}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.52) 55%, var(--wl-bg) 100%)",
            }}
          />
        </div>

        <div className="relative mx-auto -mt-28 max-w-6xl px-4 pb-8 sm:-mt-32 sm:px-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={tenantName}
                  className="h-16 w-16 shrink-0 rounded-2xl border-2 border-wl-bg object-cover shadow-xl sm:h-20 sm:w-20"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-wl-bg bg-wl-primary font-heading text-2xl font-bold text-wl-primary-fg shadow-xl sm:h-20 sm:w-20">
                  {tenantName.slice(0, 1)}
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        liveStatus.isOpen ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />
                    {liveStatus.label}
                  </span>

                  {settings.onlineDiscountPercent > 0 && (
                    <span className="inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-950/75 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
                      -{settings.onlineDiscountPercent}% no Pix Online
                    </span>
                  )}
                </div>

                <h1 className="mt-2.5 font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                  {tenantName}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {settings.googleMapsUrl && (
                <a
                  href={settings.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-wl-border bg-wl-surface px-3.5 text-xs font-medium transition hover:border-wl-border-strong"
                >
                  <MapPin className="h-3.5 w-3.5 text-wl-primary" />
                  Como chegar
                  <ArrowUpRight className="h-3.5 w-3.5 text-wl-muted" />
                </a>
              )}
              {settings.instagram && (
                <a
                  href={`https://instagram.com/${settings.instagram.replace("@", "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-wl-border bg-wl-surface px-3.5 text-xs font-medium transition hover:border-wl-border-strong"
                >
                  <Instagram className="h-3.5 w-3.5 text-wl-primary" />
                  {settings.instagram}
                </a>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl text-sm leading-relaxed text-wl-muted">
              {slogan || `Atendimento personalizado com hora marcada em ${tenantName}.`}
            </p>
            {settings.address && (
              <p className="flex items-center gap-1.5 text-xs text-wl-muted">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-wl-primary" />
                <span>{settings.address}</span>
              </p>
            )}
          </div>

          {/* TABS DE NAVEGAÇÃO (BOOKSY / FRESHA) */}
          <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto border-t border-wl-border pt-4">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? "bg-wl-primary text-wl-primary-fg shadow-sm"
                      : "border border-wl-border bg-wl-surface text-wl-muted hover:border-wl-border-strong hover:text-wl-text"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        active
                          ? "bg-black/20 text-wl-primary-fg"
                          : "bg-wl-primary text-wl-primary-fg"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTEÚDO DA ABA SELECIONADA */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeTab === "agendar" && (
          <BookingWizard
            slug={slug}
            tenantName={tenantName}
            services={services}
            barbers={barbers}
            products={products}
            settings={settings}
            selectedProductIds={selectedProductIds}
            onToggleProduct={toggleProduct}
            preselectedBarberId={pickedBarberId}
            preselectedServiceIds={initialServiceIds}
            onClearPreselection={() => setPickedBarberId(null)}
          />
        )}

        {/* ABA CLUBE DE ASSINATURA */}
        {activeTab === "clube" && canShowClub && (
          <div className="animate-fade-in">
            <div className="mb-6 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-wl-primary">
                Clube de Assinatura
              </p>
              <h2 className="mt-1 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                Visual alinhado toda semana por um valor fixo mensal
              </h2>
              <p className="mt-2 text-sm text-wl-muted">
                Escolha o plano ideal para sua rotina e ative diretamente com a
                recepção da {tenantName}.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {clubPlans.map((club, idx) => (
                <div
                  key={club.id}
                  className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                    idx === 0
                      ? "border-wl-primary bg-wl-surface"
                      : "border-wl-border bg-wl-surface"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        {idx === 0 && (
                          <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-wl-primary px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-wl-primary-fg">
                            <Crown className="h-3 w-3" />
                            Mais escolhido
                          </span>
                        )}
                        <h3 className="font-heading text-xl font-semibold">
                          {club.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-wl-muted">
                          {club.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold tabular-nums text-wl-primary">
                          {formatCurrencyBRL(club.priceCents)}
                        </p>
                        <p className="text-[11px] text-wl-muted">por mês</p>
                      </div>
                    </div>

                    <ul className="mt-5 space-y-2.5 border-t border-wl-border pt-5 text-xs">
                      {club.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-wl-primary" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-2">
                    <a
                      href={toWhatsAppLink(
                        settings.whatsapp || "11999999999",
                        `Olá! Quero assinar o plano *${club.name}* (${formatCurrencyBRL(
                          club.priceCents
                        )}/mês) na ${tenantName}.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-wl-primary px-4 text-xs font-semibold text-wl-primary-fg transition hover:bg-wl-primary-hover"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Assinar plano pelo WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA PRODUTOS EM LOJA */}
        {activeTab === "produtos" && settings.showProducts && (
          <div className="animate-fade-in">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-wl-primary">
                  Boutique da Unidade
                </p>
                <h2 className="mt-1 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                  Produtos selecionados pelos nossos barbeiros
                </h2>
              </div>
              {selectedProductIds.length > 0 && (
                <Button
                  type="button"
                  variant="tenant"
                  size="sm"
                  onClick={() => setActiveTab("agendar")}
                >
                  Ir para agendamento ({selectedProductIds.length} reservado)
                </Button>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((prod) => {
                const added = selectedProductIds.includes(prod.id);
                return (
                  <div
                    key={prod.id}
                    className="group overflow-hidden rounded-2xl border border-wl-border bg-wl-surface transition hover:border-wl-border-strong"
                  >
                    <div className="aspect-square w-full overflow-hidden bg-wl-bg">
                      {prod.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={prod.imageUrl}
                          alt={prod.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ShoppingBag className="h-10 w-10 text-wl-muted" />
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-heading text-base font-semibold leading-snug">
                          {prod.name}
                        </h3>
                        <span className="shrink-0 text-sm font-bold tabular-nums text-wl-primary">
                          {formatCurrencyBRL(prod.priceCents)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-wl-muted">
                        {prod.description}
                      </p>
                      <Button
                        type="button"
                        variant={added ? "tenant" : "tenantOutline"}
                        size="sm"
                        onClick={() => toggleProduct(prod.id)}
                        className="mt-4 w-full"
                      >
                        {added ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Reservado para o corte
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Reservar no próximo corte
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ABA EQUIPE, HORÁRIOS E FIDELIDADE */}
        {activeTab === "sobre" && (
          <div className="animate-fade-in space-y-8">
            {/* Equipe com retratos editoriais */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-wl-primary">
                Profissionais
              </p>
              <h2 className="mt-1 font-heading text-2xl font-semibold tracking-tight">
                Conheça nossa equipe
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {barbers.map((barber) => (
                  <div
                    key={barber.id}
                    className="group overflow-hidden rounded-2xl border border-wl-border bg-wl-surface transition hover:border-wl-border-strong"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-wl-bg">
                      {barber.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={barber.avatarUrl}
                          alt={barber.name}
                          className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-heading text-3xl font-semibold text-wl-primary">
                          {barber.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <h3 className="font-heading text-lg font-semibold">
                        {barber.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-wl-primary">
                        {barber.specialty}
                      </p>
                      {barber.bio && (
                        <p className="mt-2.5 text-xs leading-relaxed text-wl-muted">
                          {barber.bio}
                        </p>
                      )}
                      {barber.nextSlotLabel && (
                        <p className="mt-3 text-[11px] font-medium text-emerald-500">
                          Próximo horário: {barber.nextSlotLabel}
                        </p>
                      )}
                      <Button
                        type="button"
                        variant="tenantOutline"
                        size="sm"
                        onClick={() => handleBookWithBarber(barber)}
                        className="mt-4 w-full"
                      >
                        Agendar com {barber.name.split(" ")[0]}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Horários & Localização + Cartão Fidelidade */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-wl-border bg-wl-surface p-6">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-wl-primary" />
                  <h3 className="font-heading text-lg font-semibold">
                    Horário de funcionamento
                  </h3>
                </div>
                <dl className="mt-4 divide-y divide-wl-border text-xs">
                  {WEEKDAYS_ORDER.map(({ key, label }) => {
                    const day = settings.openingHours?.[key];
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between py-2.5"
                      >
                        <dt className="text-wl-muted">{label}</dt>
                        <dd className="font-medium tabular-nums">
                          {day?.enabled ? (
                            `${day.open} – ${day.close}`
                          ) : (
                            <span className="text-wl-muted">Fechado</span>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>

              <div className="flex flex-col justify-between gap-5">
                <div className="rounded-2xl border border-wl-border bg-wl-surface p-6">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-wl-primary" />
                    <h3 className="font-heading text-lg font-semibold">
                      Localização e contato
                    </h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-wl-muted">
                    {settings.address || "Endereço informado no agendamento."}
                  </p>
                  <p className="mt-2 text-xs text-wl-muted">
                    WhatsApp:{" "}
                    <strong className="text-wl-text">
                      {formatWhatsAppBR(settings.whatsapp)}
                    </strong>
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {settings.googleMapsUrl && (
                      <a
                        href={settings.googleMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-wl-primary px-4 text-xs font-semibold text-wl-primary-fg transition hover:bg-wl-primary-hover"
                      >
                        Abrir no Google Maps
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {settings.whatsapp && (
                      <a
                        href={toWhatsAppLink(
                          settings.whatsapp,
                          `Olá! Gostaria de falar com a ${tenantName}.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-wl-border bg-wl-bg px-4 text-xs font-semibold transition hover:border-wl-border-strong"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
                        Chamar no WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                {settings.showLoyaltyCard && (
                  <div className="rounded-2xl border border-wl-primary-border bg-wl-primary-soft p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wl-primary text-wl-primary-fg">
                          <Award className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="font-heading text-base font-semibold">
                            Cartão Fidelidade Digital
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-wl-muted">
                            A cada atendimento concluído você ganha 1 selo. Ao
                            completar 10 selos, o próximo corte é cortesia.
                          </p>
                        </div>
                      </div>
                    </div>
                    <Link
                      href={`/${slug}/minha-conta`}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-wl-primary hover:underline"
                    >
                      Consultar meus selos acumulados
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
