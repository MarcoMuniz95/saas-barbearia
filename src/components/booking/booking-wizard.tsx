"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Scissors,
  Sparkles,
  Calendar,
  ShoppingBag,
  Zap,
  ShieldCheck,
  MessageCircle,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Crown,
  Loader2,
} from "lucide-react";
import {
  formatCurrencyBRL,
  formatWhatsAppBR,
  formatCpfCnpj,
  formatDateTimeBR,
} from "@/lib/formatters/br";
import type { ComputedSlot } from "@/lib/availability/engine";

export interface WizardService {
  id: string;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  durationMin: number;
  isCombo: boolean;
  featured: boolean;
}

export interface WizardBarber {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  avatarUrl: string;
}

export interface WizardProduct {
  id: string;
  name: string;
  description: string;
  priceCents: number;
}

export interface WizardSettings {
  slotIntervalMin: number;
  cancelPolicyHours: number;
  requireFullRegistration: boolean;
  requireDeposit: boolean;
  depositPercent: number;
  onlineDiscountPercent: number;
  noShowRetentionPercent: number;
  vipSlotEnabled: boolean;
  vipSlotMarkupPercent: number;
  upsellEnabled: boolean;
  showProducts: boolean;
}

interface DateOption {
  dateStr: string;
  labelTop: string;
  labelDay: string;
  labelMonth: string;
}

function generateUpcomingDates(days = 10): DateOption[] {
  const options: DateOption[] = [];
  const weekdayShort = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const monthShort = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ];

  // Começa em amanhã como padrão seguro (ou hoje como 1ª opção) para sempre ter slots abertos
  const base = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(base.getTime() + i * 24 * 60 * 60 * 1000);
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d); // YYYY-MM-DD

    const localRef = new Date(`${parts}T12:00:00-03:00`);
    const dayNum = parts.slice(8, 10);
    const monthIdx = parseInt(parts.slice(5, 7), 10) - 1;

    options.push({
      dateStr: parts,
      labelTop:
        i === 0 ? "Hoje" : i === 1 ? "Amanhã" : weekdayShort[localRef.getUTCDay()],
      labelDay: dayNum,
      labelMonth: monthShort[monthIdx] || "",
    });
  }
  return options;
}

interface ConfirmedBooking {
  id: string;
  code: string;
  barberName: string;
  serviceNames: string[];
  productNames: string[];
  startAt: string;
  totalDurationMin: number;
  vipAddonCents: number;
  discountCents: number;
  finalPriceCents: number;
  clientWhatsapp: string;
  googleCalendarUrl: string;
  whatsappConfirmUrl: string;
}

export function BookingWizard({
  slug,
  tenantName,
  services,
  barbers,
  products,
  settings,
}: {
  slug: string;
  tenantName: string;
  services: WizardService[];
  barbers: WizardBarber[];
  products: WizardProduct[];
  settings: WizardSettings;
}) {
  const dateOptions = React.useMemo(() => generateUpcomingDates(10), []);

  // Escolhe por padrão o próximo dia útil (não domingo) para abrir já com horários disponíveis
  const initialDate = React.useMemo(() => {
    const tomorrow = dateOptions[1] || dateOptions[0];
    const ref = new Date(`${tomorrow.dateStr}T12:00:00-03:00`);
    if (ref.getUTCDay() === 0 && dateOptions[2]) {
      return dateOptions[2].dateStr;
    }
    return tomorrow.dateStr;
  }, [dateOptions]);

  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(1);
  const [categoryFilter, setCategoryFilter] = React.useState<string>("Todos");
  const [selectedServiceIds, setSelectedServiceIds] = React.useState<string[]>(
    services[0] ? [services[0].id] : []
  );
  const [selectedBarberId, setSelectedBarberId] = React.useState<string>("ANY");
  const [selectedDate, setSelectedDate] = React.useState<string>(initialDate);
  const [slots, setSlots] = React.useState<ComputedSlot[]>([]);
  const [slotsReason, setSlotsReason] = React.useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = React.useState(false);
  const [selectedSlot, setSelectedSlot] = React.useState<ComputedSlot | null>(
    null
  );

  // Passo 4 — Checkout + Alavancas de Receita
  const [selectedProductIds, setSelectedProductIds] = React.useState<string[]>(
    []
  );
  const [payMode, setPayMode] = React.useState<"PIX_ONLINE" | "IN_STORE">(
    settings.onlineDiscountPercent > 0 || settings.requireDeposit
      ? "PIX_ONLINE"
      : "IN_STORE"
  );
  const [clientName, setClientName] = React.useState("");
  const [clientWhatsapp, setClientWhatsapp] = React.useState("");
  const [clientCpf, setClientCpf] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [confirmed, setConfirmed] = React.useState<ConfirmedBooking | null>(
    null
  );

  const categories = React.useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ["Todos", ...unique];
  }, [services]);

  const filteredServices = React.useMemo(() => {
    if (categoryFilter === "Todos") return services;
    return services.filter((s) => s.category === categoryFilter);
  }, [services, categoryFilter]);

  const selectedServices = React.useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const totalDurationMin = React.useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMin, 0),
    [selectedServices]
  );

  const servicesSubtotalCents = React.useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.priceCents, 0),
    [selectedServices]
  );

  const vipAddonCents = React.useMemo(() => {
    if (!selectedSlot?.isVip) return 0;
    return Math.round(
      servicesSubtotalCents * (selectedSlot.vipMarkupPercent / 100)
    );
  }, [selectedSlot, servicesSubtotalCents]);

  const upsellSubtotalCents = React.useMemo(
    () =>
      products
        .filter((p) => selectedProductIds.includes(p.id))
        .reduce((sum, p) => sum + p.priceCents, 0),
    [products, selectedProductIds]
  );

  const grossCents = servicesSubtotalCents + vipAddonCents + upsellSubtotalCents;
  const pixDiscountCents =
    payMode === "PIX_ONLINE" && settings.onlineDiscountPercent > 0
      ? Math.round(grossCents * (settings.onlineDiscountPercent / 100))
      : 0;
  const finalTotalCents = Math.max(0, grossCents - pixDiscountCents);

  // Carrega slots reais ao entrar no Passo 3 ou mudar data/barbeiro/duração
  React.useEffect(() => {
    if (step !== 3 || totalDurationMin <= 0) return;
    let active = true;
    setLoadingSlots(true);
    setSlotsReason(null);

    fetch(
      `/api/availability?slug=${encodeURIComponent(
        slug
      )}&date=${encodeURIComponent(
        selectedDate
      )}&durationMin=${totalDurationMin}&barberId=${encodeURIComponent(
        selectedBarberId
      )}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const fetchedSlots: ComputedSlot[] = data.slots || [];
        setSlots(fetchedSlots);
        setSlotsReason(data.open === false ? data.reason : null);
        setSelectedSlot((prev) =>
          prev ? fetchedSlots.find((s) => s.time === prev.time) || null : null
        );
      })
      .catch(() => {
        if (!active) return;
        setSlots([]);
        setSlotsReason("Não foi possível carregar os horários.");
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [step, slug, selectedDate, totalDurationMin, selectedBarberId]);

  function toggleService(id: string) {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleProduct(id: string) {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSlot || selectedServiceIds.length === 0) return;

    setSubmitError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          serviceIds: selectedServiceIds,
          productIds: selectedProductIds,
          barberId: selectedBarberId,
          date: selectedDate,
          time: selectedSlot.time,
          clientName,
          clientWhatsapp,
          clientCpf,
          payMode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Não foi possível confirmar o agendamento.");
        setSubmitting(false);
        return;
      }

      setConfirmed(data.booking);
      setSubmitting(false);
    } catch {
      setSubmitError("Erro de conexão ao confirmar sua reserva.");
      setSubmitting(false);
    }
  }

  // ==========================================================================
  // TELA DE SUCESSO DO AGENDAMENTO
  // ==========================================================================
  if (confirmed) {
    return (
      <div className="rounded-3xl border border-wl-border bg-wl-surface p-6 shadow-xl">
        <div className="flex flex-col items-center text-center">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full shadow-lg"
            style={{
              backgroundColor: "var(--wl-primary)",
              color: "var(--wl-primary-fg)",
            }}
          >
            <Check className="h-7 w-7" />
          </div>
          <span className="mt-3 text-xs font-bold uppercase tracking-wider text-wl-muted">
            Reserva Confirmada • #{confirmed.code}
          </span>
          <h3 className="mt-1 font-heading text-2xl font-bold">
            Horário reservado com sucesso!
          </h3>
          <p className="mt-1 text-xs text-wl-muted">
            Te esperamos na <strong>{tenantName}</strong>.
          </p>
        </div>

        <div className="mt-6 space-y-2.5 rounded-2xl border border-wl-border bg-wl-bg p-4 text-xs">
          <div className="flex justify-between">
            <span className="text-wl-muted">Data e Horário</span>
            <span className="font-bold">
              {formatDateTimeBR(confirmed.startAt)} ({confirmed.totalDurationMin}{" "}
              min)
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-wl-muted">Profissional</span>
            <span className="font-bold">{confirmed.barberName}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-wl-muted">Serviço(s)</span>
            <span className="text-right font-bold">
              {confirmed.serviceNames.join(" + ")}
            </span>
          </div>
          {confirmed.productNames.length > 0 && (
            <div className="flex justify-between gap-3">
              <span className="text-wl-muted">Produto Reservado</span>
              <span className="text-right font-bold">
                {confirmed.productNames.join(", ")}
              </span>
            </div>
          )}
          {confirmed.discountCents > 0 && (
            <div className="flex justify-between text-emerald-500">
              <span>Desconto Pix Online</span>
              <span className="font-bold">
                - {formatCurrencyBRL(confirmed.discountCents)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-wl-border pt-2.5 text-sm">
            <span className="font-bold">Total</span>
            <span
              className="font-extrabold"
              style={{ color: "var(--wl-primary)" }}
            >
              {formatCurrencyBRL(confirmed.finalPriceCents)}
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
          <a
            href={confirmed.whatsappConfirmUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-xs font-bold text-white shadow transition hover:bg-emerald-600"
          >
            <MessageCircle className="h-4 w-4" />
            Confirmar no WhatsApp
          </a>
          <a
            href={confirmed.googleCalendarUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-wl-border bg-wl-bg px-4 py-3 text-xs font-bold transition hover:opacity-85"
          >
            <CalendarPlus className="h-4 w-4" />
            Adicionar ao Calendário
          </a>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2">
          <Link
            href={`/${slug}/minha-conta?whatsapp=${confirmed.clientWhatsapp}`}
            className="text-xs font-bold underline underline-offset-4"
            style={{ color: "var(--wl-primary)" }}
          >
            Ver no meu histórico & Cartão Fidelidade →
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmed(null);
              setSelectedSlot(null);
              setStep(1);
            }}
            className="text-xs text-wl-muted hover:underline"
          >
            Fazer outra reserva
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="agendar" className="rounded-3xl border border-wl-border bg-wl-surface p-4 shadow-lg sm:p-6">
      {/* Barra de Passos 1..4 */}
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-heading text-base font-bold">
            Agendar Horário
          </span>
          <span className="text-wl-muted">Passo {step} de 4</span>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {[
            { n: 1, label: "Serviço" },
            { n: 2, label: "Barbeiro" },
            { n: 3, label: "Horário" },
            { n: 4, label: "Confirmar" },
          ].map((item) => {
            const active = step === item.n;
            const done = step > item.n;
            return (
              <button
                key={item.n}
                type="button"
                disabled={item.n > step}
                onClick={() => item.n < step && setStep(item.n as 1 | 2 | 3 | 4)}
                className="flex flex-col items-start gap-1 text-left disabled:cursor-default"
              >
                <div
                  className="h-1.5 w-full rounded-full transition-all"
                  style={{
                    backgroundColor:
                      active || done ? "var(--wl-primary)" : "var(--wl-border)",
                    opacity: active ? 1 : done ? 0.7 : 0.4,
                  }}
                />
                <span
                  className={`text-[11px] font-semibold ${
                    active ? "opacity-100" : "text-wl-muted"
                  }`}
                >
                  {item.n}. {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* PASSO 1: SELEÇÃO DE SERVIÇO(S) OU COMBO                              */}
      {/* ==================================================================== */}
      {step === 1 && (
        <div>
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => {
              const isSelected = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className="shrink-0 rounded-full border border-wl-border px-3 py-1 text-xs font-bold transition"
                  style={
                    isSelected
                      ? {
                          backgroundColor: "var(--wl-primary)",
                          color: "var(--wl-primary-fg)",
                        }
                      : undefined
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {filteredServices.map((svc) => {
              const checked = selectedServiceIds.includes(svc.id);
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => toggleService(svc.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition"
                  style={{
                    borderColor: checked
                      ? "var(--wl-primary)"
                      : "var(--wl-border)",
                    backgroundColor: "var(--wl-bg)",
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-heading text-sm font-bold">
                        {svc.name}
                      </span>
                      {svc.isCombo && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase"
                          style={{
                            backgroundColor: "var(--wl-primary)",
                            color: "var(--wl-primary-fg)",
                          }}
                        >
                          Combo
                        </span>
                      )}
                    </div>
                    {svc.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-wl-muted">
                        {svc.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-3 text-xs font-bold">
                      <span style={{ color: "var(--wl-primary)" }}>
                        {formatCurrencyBRL(svc.priceCents)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-normal text-wl-muted">
                        <Clock className="h-3 w-3" />
                        {svc.durationMin} min
                      </span>
                    </div>
                  </div>

                  <div
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border"
                    style={
                      checked
                        ? {
                            backgroundColor: "var(--wl-primary)",
                            borderColor: "var(--wl-primary)",
                            color: "var(--wl-primary-fg)",
                          }
                        : { borderColor: "var(--wl-border)" }
                    }
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-wl-border pt-4">
            <div>
              <p className="text-xs text-wl-muted">
                {selectedServices.length} selecionado(s) • {totalDurationMin} min
              </p>
              <p className="text-base font-extrabold">
                {formatCurrencyBRL(servicesSubtotalCents)}
              </p>
            </div>
            <button
              type="button"
              disabled={selectedServiceIds.length === 0}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 text-xs font-extrabold shadow transition disabled:opacity-40"
              style={{
                backgroundColor: "var(--wl-primary)",
                color: "var(--wl-primary-fg)",
              }}
            >
              Escolher Barbeiro
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PASSO 2: ESCOLHA DO BARBEIRO (OU SEM PREFERÊNCIA)                    */}
      {/* ==================================================================== */}
      {step === 2 && (
        <div>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setSelectedBarberId("ANY");
                setStep(3);
              }}
              className="flex w-full items-center justify-between rounded-2xl border p-4 text-left transition"
              style={{
                borderColor:
                  selectedBarberId === "ANY"
                    ? "var(--wl-primary)"
                    : "var(--wl-border)",
                backgroundColor: "var(--wl-bg)",
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: "var(--wl-primary)",
                    color: "var(--wl-primary-fg)",
                  }}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold">
                    Sem preferência (Próximo disponível)
                  </p>
                  <p className="text-xs text-wl-muted">
                    Mostra todos os horários livres da equipe
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-wl-muted" />
            </button>

            {barbers.map((barber) => {
              const active = selectedBarberId === barber.id;
              return (
                <button
                  key={barber.id}
                  type="button"
                  onClick={() => {
                    setSelectedBarberId(barber.id);
                    setStep(3);
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border p-4 text-left transition"
                  style={{
                    borderColor: active
                      ? "var(--wl-primary)"
                      : "var(--wl-border)",
                    backgroundColor: "var(--wl-bg)",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-wl-border bg-wl-surface font-heading text-sm font-bold">
                      <Scissors
                        className="h-4 w-4"
                        style={{ color: "var(--wl-primary)" }}
                      />
                    </div>
                    <div>
                      <p className="font-heading text-sm font-bold">
                        {barber.name}
                      </p>
                      <p className="text-xs text-wl-muted">{barber.specialty}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-wl-muted" />
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex justify-between border-t border-wl-border pt-4">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1 text-xs font-bold text-wl-muted hover:opacity-80"
            >
              <ChevronLeft className="h-4 w-4" />
              Voltar
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PASSO 3: DATA E HORÁRIOS DISPONÍVEIS EM TEMPO REAL                   */}
      {/* ==================================================================== */}
      {step === 3 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-wl-muted">
            <Calendar className="h-3.5 w-3.5" />
            Selecione o dia
          </p>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {dateOptions.map((d) => {
              const active = selectedDate === d.dateStr;
              return (
                <button
                  key={d.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(d.dateStr)}
                  className="flex min-w-[68px] flex-col items-center rounded-2xl border px-3 py-2.5 text-center transition"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--wl-primary)",
                          borderColor: "var(--wl-primary)",
                          color: "var(--wl-primary-fg)",
                        }
                      : {
                          borderColor: "var(--wl-border)",
                          backgroundColor: "var(--wl-bg)",
                        }
                  }
                >
                  <span className="text-[10px] font-bold uppercase opacity-80">
                    {d.labelTop}
                  </span>
                  <span className="mt-0.5 text-lg font-extrabold leading-none">
                    {d.labelDay}
                  </span>
                  <span className="mt-0.5 text-[10px] opacity-75">
                    {d.labelMonth}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold text-wl-muted">
                Horários livres ({totalDurationMin} min)
              </span>
              {settings.vipSlotEnabled && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-500">
                  <Crown className="h-3 w-3" />
                  Horário VIP +{settings.vipSlotMarkupPercent}%
                </span>
              )}
            </div>

            {loadingSlots ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-wl-border bg-wl-bg py-10 text-xs text-wl-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                Calculando disponibilidade real...
              </div>
            ) : slotsReason ? (
              <div className="rounded-2xl border border-wl-border bg-wl-bg p-6 text-center text-xs text-wl-muted">
                {slotsReason} Escolha outra data acima.
              </div>
            ) : slots.length === 0 ? (
              <div className="rounded-2xl border border-wl-border bg-wl-bg p-6 text-center text-xs text-wl-muted">
                Nenhum horário restante para esta data (expediente encerrado ou
                agenda cheia). Selecione outro dia acima!
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((slot) => {
                  const active = selectedSlot?.time === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className="relative flex flex-col items-center justify-center rounded-xl border py-2.5 text-xs font-extrabold transition"
                      style={
                        active
                          ? {
                              backgroundColor: "var(--wl-primary)",
                              borderColor: "var(--wl-primary)",
                              color: "var(--wl-primary-fg)",
                            }
                          : {
                              borderColor: "var(--wl-border)",
                              backgroundColor: "var(--wl-bg)",
                            }
                      }
                    >
                      <span>{slot.time}</span>
                      {slot.isVip && (
                        <span className="mt-0.5 text-[9px] font-bold uppercase opacity-85">
                          ★ VIP
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-wl-border pt-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1 text-xs font-bold text-wl-muted hover:opacity-80"
            >
              <ChevronLeft className="h-4 w-4" />
              Voltar
            </button>
            <button
              type="button"
              disabled={!selectedSlot}
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 text-xs font-extrabold shadow transition disabled:opacity-40"
              style={{
                backgroundColor: "var(--wl-primary)",
                color: "var(--wl-primary-fg)",
              }}
            >
              Continuar
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PASSO 4: CONFIRMAÇÃO + UPSELL DE PRODUTO + DESCONTO PIX ONLINE       */}
      {/* ==================================================================== */}
      {step === 4 && selectedSlot && (
        <form onSubmit={handleConfirmBooking} className="space-y-4">
          {submitError && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs font-semibold text-red-400">
              {submitError}
            </div>
          )}

          {/* Resumo compacto */}
          <div className="rounded-2xl border border-wl-border bg-wl-bg p-3.5 text-xs">
            <div className="flex items-center justify-between font-bold">
              <span>{selectedServices.map((s) => s.name).join(" + ")}</span>
              <span>
                {selectedDate.split("-").reverse().join("/")} às{" "}
                {selectedSlot.time}
              </span>
            </div>
            <p className="mt-1 text-wl-muted">
              Profissional:{" "}
              {selectedBarberId === "ANY"
                ? selectedSlot.recommendedBarberName
                : barbers.find((b) => b.id === selectedBarberId)?.name}
            </p>
          </div>

          {/* Alavanca Modo Gestor: Upsell Inteligente de Produto no Checkout */}
          {settings.upsellEnabled &&
            settings.showProducts &&
            products.length > 0 && (
              <div className="rounded-2xl border border-wl-border bg-wl-bg p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold">
                  <ShoppingBag
                    className="h-3.5 w-3.5"
                    style={{ color: "var(--wl-primary)" }}
                  />
                  <span>Leve junto no dia do corte (1 toque):</span>
                </div>
                <div className="space-y-2">
                  {products.slice(0, 2).map((prod) => {
                    const added = selectedProductIds.includes(prod.id);
                    return (
                      <div
                        key={prod.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-wl-border bg-wl-surface px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-bold">{prod.name}</p>
                          <p className="text-[11px] text-wl-muted">
                            + {formatCurrencyBRL(prod.priceCents)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleProduct(prod.id)}
                          className="rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition"
                          style={
                            added
                              ? {
                                  backgroundColor: "var(--wl-primary)",
                                  borderColor: "var(--wl-primary)",
                                  color: "var(--wl-primary-fg)",
                                }
                              : { borderColor: "var(--wl-border)" }
                          }
                        >
                          {added ? "✓ Adicionado" : "+ Adicionar"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Escolha de Pagamento: Desconto Inteligente Pix Online vs No Balcão */}
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPayMode("PIX_ONLINE")}
              className="rounded-2xl border p-3 text-left text-xs transition"
              style={{
                borderColor:
                  payMode === "PIX_ONLINE"
                    ? "var(--wl-primary)"
                    : "var(--wl-border)",
                backgroundColor: "var(--wl-bg)",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 font-extrabold">
                  <Zap
                    className="h-3.5 w-3.5"
                    style={{ color: "var(--wl-primary)" }}
                  />
                  Pix Online Agora
                </span>
                {settings.onlineDiscountPercent > 0 && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-500">
                    -{settings.onlineDiscountPercent}% OFF
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-wl-muted">
                Horário 100% garantido sem fila no caixa.
              </p>
            </button>

            {!settings.requireDeposit && (
              <button
                type="button"
                onClick={() => setPayMode("IN_STORE")}
                className="rounded-2xl border p-3 text-left text-xs transition"
                style={{
                  borderColor:
                    payMode === "IN_STORE"
                      ? "var(--wl-primary)"
                      : "var(--wl-border)",
                  backgroundColor: "var(--wl-bg)",
                }}
              >
                <span className="font-extrabold">Pagar na Barbearia</span>
                <p className="mt-1 text-[11px] text-wl-muted">
                  Pix, Cartão ou Dinheiro após o atendimento.
                </p>
              </button>
            )}
          </div>

          {/* Dados do Cliente (Mobile-First Rápido) */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold">Seu Nome *</label>
              <input
                type="text"
                required
                placeholder="Ex: Gabriel Silveira"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full rounded-xl border border-wl-border bg-wl-bg px-3 py-2.5 text-sm text-wl-text placeholder:text-wl-muted outline-none focus:border-[var(--wl-primary)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">
                WhatsApp com DDD *
              </label>
              <input
                type="tel"
                required
                placeholder="(11) 99999-9999"
                value={clientWhatsapp}
                onChange={(e) =>
                  setClientWhatsapp(formatWhatsAppBR(e.target.value))
                }
                className="w-full rounded-xl border border-wl-border bg-wl-bg px-3 py-2.5 text-sm text-wl-text placeholder:text-wl-muted outline-none focus:border-[var(--wl-primary)]"
              />
            </div>
          </div>

          {settings.requireFullRegistration && (
            <div>
              <label className="mb-1 block text-xs font-bold">
                CPF (exigido pela unidade) *
              </label>
              <input
                type="text"
                required
                placeholder="000.000.000-00"
                value={clientCpf}
                onChange={(e) => setClientCpf(formatCpfCnpj(e.target.value))}
                className="w-full rounded-xl border border-wl-border bg-wl-bg px-3 py-2.5 text-sm text-wl-text placeholder:text-wl-muted outline-none focus:border-[var(--wl-primary)]"
              />
            </div>
          )}

          {/* Proteção Antifalta Transparente */}
          <div className="flex items-start gap-2 rounded-xl border border-wl-border bg-wl-bg p-2.5 text-[11px] text-wl-muted">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: "var(--wl-primary)" }}
            />
            <span>
              Cancelamento gratuito até {settings.cancelPolicyHours}h antes. Em
              reservas pré-pagas com falta sem aviso,{" "}
              {settings.noShowRetentionPercent}% cobre o horário reservado e o
              restante vira crédito automático na loja.
            </span>
          </div>

          {/* Rodapé Total + Botão Confirmar */}
          <div className="flex items-center justify-between border-t border-wl-border pt-4">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1 text-xs font-bold text-wl-muted hover:opacity-80"
            >
              <ChevronLeft className="h-4 w-4" />
              Voltar
            </button>

            <div className="flex items-center gap-4">
              <div className="text-right">
                {(pixDiscountCents > 0 || vipAddonCents > 0) && (
                  <p className="text-[11px] text-wl-muted">
                    {vipAddonCents > 0 && `Inclui VIP +${formatCurrencyBRL(vipAddonCents)} `}
                    {pixDiscountCents > 0 && `• Pix -${formatCurrencyBRL(pixDiscountCents)}`}
                  </p>
                )}
                <p
                  className="text-lg font-extrabold"
                  style={{ color: "var(--wl-primary)" }}
                >
                  {formatCurrencyBRL(finalTotalCents)}
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-extrabold shadow-lg transition hover:opacity-90 disabled:opacity-50"
                style={{
                  backgroundColor: "var(--wl-primary)",
                  color: "var(--wl-primary-fg)",
                }}
              >
                {submitting ? "Confirmando..." : "Confirmar Agendamento"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
