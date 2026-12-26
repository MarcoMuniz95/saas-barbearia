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
  Sun,
  Sunset,
  Moon,
  MapPin,
  Copy,
  CheckCheck,
  Plus,
  Bell,
  ArrowRight,
  UserCheck,
} from "lucide-react";
import {
  formatCurrencyBRL,
  formatWhatsAppBR,
  formatCpfCnpj,
  formatDateTimeBR,
  toWhatsAppLink,
} from "@/lib/formatters/br";
import type { ComputedSlot } from "@/lib/availability/engine";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import type {
  WizardService,
  WizardBarber,
  WizardProduct,
  WizardSettings,
  ConfirmedBooking,
} from "./types";

const WEEKDAY_KEYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

interface DateOption {
  dateStr: string;
  weekdayKey: string;
  labelTop: string;
  labelDay: string;
  labelMonth: string;
  isShopOpen: boolean;
}

function generateUpcomingDates(
  openingHours: WizardSettings["openingHours"],
  days = 14
): DateOption[] {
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

  const base = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(base.getTime() + i * 24 * 60 * 60 * 1000);
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);

    const localRef = new Date(`${parts}T12:00:00-03:00`);
    const dayIdx = localRef.getUTCDay();
    const weekdayKey = WEEKDAY_KEYS[dayIdx];
    const dayNum = parts.slice(8, 10);
    const monthIdx = parseInt(parts.slice(5, 7), 10) - 1;
    const isShopOpen = openingHours?.[weekdayKey]?.enabled !== false;

    options.push({
      dateStr: parts,
      weekdayKey,
      labelTop: i === 0 ? "Hoje" : i === 1 ? "Amanhã" : weekdayShort[dayIdx],
      labelDay: dayNum,
      labelMonth: monthShort[monthIdx] || "",
      isShopOpen,
    });
  }
  return options;
}

function formatDurationHuman(totalMin: number): string {
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}

function groupSlotsByPeriod(slots: ComputedSlot[]) {
  const morning: ComputedSlot[] = [];
  const afternoon: ComputedSlot[] = [];
  const evening: ComputedSlot[] = [];

  for (const s of slots) {
    const hour = parseInt(s.time.slice(0, 2), 10);
    if (hour < 12) morning.push(s);
    else if (hour < 18) afternoon.push(s);
    else evening.push(s);
  }

  return [
    { id: "morning", label: "Manhã", icon: Sun, slots: morning },
    { id: "afternoon", label: "Tarde", icon: Sunset, slots: afternoon },
    { id: "evening", label: "Noite", icon: Moon, slots: evening },
  ].filter((g) => g.slots.length > 0);
}

export function BookingWizard({
  slug,
  tenantName,
  services,
  barbers,
  products,
  settings,
  selectedProductIds,
  onToggleProduct,
  preselectedBarberId,
  preselectedServiceIds,
  onClearPreselection,
}: {
  slug: string;
  tenantName: string;
  services: WizardService[];
  barbers: WizardBarber[];
  products: WizardProduct[];
  settings: WizardSettings;
  selectedProductIds: string[];
  onToggleProduct: (id: string) => void;
  preselectedBarberId?: string | null;
  preselectedServiceIds?: string[];
  onClearPreselection?: () => void;
}) {
  const { toast } = useToast();
  const wizardTopRef = React.useRef<HTMLDivElement>(null);

  const dateOptions = React.useMemo(
    () => generateUpcomingDates(settings.openingHours, 14),
    [settings.openingHours]
  );

  const initialDate = React.useMemo(() => {
    const firstOpenAfterToday = dateOptions.find(
      (d, idx) => idx >= 1 && d.isShopOpen
    );
    const firstOpen = dateOptions.find((d) => d.isShopOpen);
    return (firstOpenAfterToday || firstOpen || dateOptions[0])?.dateStr || "";
  }, [dateOptions]);

  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(1);
  const [categoryFilter, setCategoryFilter] = React.useState<string>("Todos");
  const [selectedServiceIds, setSelectedServiceIds] = React.useState<string[]>(
    preselectedServiceIds && preselectedServiceIds.length > 0
      ? preselectedServiceIds
      : []
  );
  const [selectedBarberId, setSelectedBarberId] = React.useState<string>(
    preselectedBarberId || "ANY"
  );
  const [selectedDate, setSelectedDate] = React.useState<string>(initialDate);
  const [slots, setSlots] = React.useState<ComputedSlot[]>([]);
  const [slotsReason, setSlotsReason] = React.useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = React.useState(false);
  const [selectedSlot, setSelectedSlot] = React.useState<ComputedSlot | null>(
    null
  );

  // Passo 4 — Checkout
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
  const [copiedPix, setCopiedPix] = React.useState(false);

  // Lista de Espera modal
  const [waitlistOpen, setWaitlistOpen] = React.useState(false);
  const [waitlistName, setWaitlistName] = React.useState("");
  const [waitlistPhone, setWaitlistPhone] = React.useState("");

  // Aplica barbeiro pré-selecionado vindo da aba Equipe
  React.useEffect(() => {
    if (preselectedBarberId) {
      setSelectedBarberId(preselectedBarberId);
      onClearPreselection?.();
    }
  }, [preselectedBarberId, onClearPreselection]);

  function goToStep(next: 1 | 2 | 3 | 4) {
    setStep(next);
    if (wizardTopRef.current) {
      const top =
        wizardTopRef.current.getBoundingClientRect().top + window.scrollY - 84;
      if (top < window.scrollY) {
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      }
    }
  }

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

  const selectedProducts = React.useMemo(
    () => products.filter((p) => selectedProductIds.includes(p.id)),
    [products, selectedProductIds]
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
    () => selectedProducts.reduce((sum, p) => sum + p.priceCents, 0),
    [selectedProducts]
  );

  const grossCents = servicesSubtotalCents + vipAddonCents + upsellSubtotalCents;
  const pixDiscountCents =
    payMode === "PIX_ONLINE" && settings.onlineDiscountPercent > 0
      ? Math.round(grossCents * (settings.onlineDiscountPercent / 100))
      : 0;
  const finalTotalCents = Math.max(0, grossCents - pixDiscountCents);

  const selectedBarberObj = React.useMemo(
    () => barbers.find((b) => b.id === selectedBarberId) || null,
    [barbers, selectedBarberId]
  );

  const groupedSlots = React.useMemo(() => groupSlotsByPeriod(slots), [slots]);

  // Carrega slots reais ao entrar no Passo 3 ou mudar data/barbeiro/duração
  React.useEffect(() => {
    if (step !== 3 || totalDurationMin <= 0 || !selectedDate) return;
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
        setSlotsReason("Não foi possível consultar os horários agora.");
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

  function jumpToNextOpenDate() {
    const currentIdx = dateOptions.findIndex((d) => d.dateStr === selectedDate);
    const next = dateOptions.find(
      (d, idx) => idx > currentIdx && d.isShopOpen
    );
    if (next) {
      setSelectedDate(next.dateStr);
      setSelectedSlot(null);
    }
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

      setConfirmed({ ...data.booking, payMode });
      setSubmitting(false);
      toast({
        title: "Horário confirmado!",
        description: `Reserva #${data.booking.code} garantida na ${tenantName}.`,
      });
    } catch {
      setSubmitError("Erro de conexão ao confirmar sua reserva.");
      setSubmitting(false);
    }
  }

  function handleCopyPixCode(code: string) {
    const mockPixPayload = `00020126580014BR.GOV.BCB.PIX0136${slug}@barbergestor.com.br5204000053039865802BR5920${tenantName.slice(0, 20)}6009SAO PAULO62120508${code}6304ABCD`;
    navigator.clipboard?.writeText(mockPixPayload).catch(() => {});
    setCopiedPix(true);
    toast({
      title: "Código Pix copiado",
      description: "Cole no aplicativo do seu banco para agilizar o check-in.",
    });
    setTimeout(() => setCopiedPix(false), 3000);
  }

  // ==========================================================================
  // TELA DE CONFIRMAÇÃO ESTILO PASS / COMPROVANTE DIGITAL
  // ==========================================================================
  if (confirmed) {
    return (
      <div className="animate-fade-up mx-auto max-w-xl">
        <div className="overflow-hidden rounded-3xl border border-wl-border bg-wl-surface shadow-soft-lg">
          <div className="border-b border-wl-border bg-wl-primary-soft px-6 py-7 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-wl-primary text-wl-primary-fg shadow-md">
              <Check className="h-7 w-7 stroke-[2.5]" />
            </div>
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-wl-primary">
              Reserva Confirmada · #{confirmed.code}
            </p>
            <h3 className="mt-1.5 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
              Tudo pronto para o seu corte
            </h3>
            <p className="mt-1 text-xs text-wl-muted">
              A sua cadeira está reservada na <strong className="text-wl-text">{tenantName}</strong>.
            </p>
          </div>

          <div className="p-6">
            <div className="divide-y divide-wl-border rounded-2xl border border-wl-border bg-wl-bg px-4 text-sm">
              <div className="flex items-center justify-between py-3.5">
                <span className="text-xs text-wl-muted">Data e Horário</span>
                <span className="font-semibold tabular-nums">
                  {formatDateTimeBR(confirmed.startAt)} ·{" "}
                  {formatDurationHuman(confirmed.totalDurationMin)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3.5">
                <span className="text-xs text-wl-muted">Profissional</span>
                <span className="font-semibold">{confirmed.barberName}</span>
              </div>
              <div className="flex items-start justify-between gap-4 py-3.5">
                <span className="text-xs text-wl-muted">Serviços</span>
                <span className="text-right font-semibold">
                  {confirmed.serviceNames.join(" + ")}
                </span>
              </div>
              {confirmed.productNames.length > 0 && (
                <div className="flex items-start justify-between gap-4 py-3.5">
                  <span className="text-xs text-wl-muted">Produtos reservados</span>
                  <span className="text-right font-semibold">
                    {confirmed.productNames.join(", ")}
                  </span>
                </div>
              )}
              {confirmed.discountCents > 0 && (
                <div className="flex items-center justify-between py-3 text-emerald-500">
                  <span className="text-xs font-medium">Desconto Pix Online</span>
                  <span className="text-xs font-semibold tabular-nums">
                    - {formatCurrencyBRL(confirmed.discountCents)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between py-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-wl-muted">
                  Total
                </span>
                <span className="text-xl font-bold tabular-nums text-wl-primary">
                  {formatCurrencyBRL(confirmed.finalPriceCents)}
                </span>
              </div>
            </div>

            {confirmed.payMode === "PIX_ONLINE" && (
              <div className="mt-4 rounded-2xl border border-wl-primary-border bg-wl-primary-soft p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Zap className="h-4 w-4 text-wl-primary" />
                    <div>
                      <p className="text-xs font-semibold">
                        Pix Copia e Cola disponível
                      </p>
                      <p className="text-[11px] text-wl-muted">
                        Pagamento antecipado com{" "}
                        {settings.onlineDiscountPercent > 0
                          ? `${settings.onlineDiscountPercent}% OFF`
                          : "check-in expresso"}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="tenant"
                    size="sm"
                    onClick={() => handleCopyPixCode(confirmed.code)}
                  >
                    {copiedPix ? (
                      <>
                        <CheckCheck className="h-3.5 w-3.5" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copiar Pix
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <a
                href={confirmed.whatsappConfirmUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar no WhatsApp
              </a>
              <a
                href={confirmed.googleCalendarUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-wl-border bg-wl-bg px-4 text-xs font-semibold transition hover:border-wl-border-strong"
              >
                <CalendarPlus className="h-4 w-4 text-wl-primary" />
                Salvar na Agenda
              </a>
            </div>

            {settings.googleMapsUrl && (
              <a
                href={settings.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-wl-border text-xs font-medium text-wl-muted transition hover:border-wl-border-strong hover:text-wl-text"
              >
                <MapPin className="h-3.5 w-3.5 text-wl-primary" />
                Abrir rota no Google Maps
              </a>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-wl-border pt-4 text-xs">
              <Link
                href={`/${slug}/minha-conta?whatsapp=${confirmed.clientWhatsapp}`}
                className="inline-flex items-center gap-1 font-semibold text-wl-primary hover:underline"
              >
                Ver reserva e Cartão Fidelidade
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setConfirmed(null);
                  setSelectedSlot(null);
                  setSelectedServiceIds([]);
                  goToStep(1);
                }}
                className="text-wl-muted transition hover:text-wl-text"
              >
                Fazer outro agendamento
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // CTA dinâmico da barra sticky (mobile & desktop summary)
  const canProceed =
    (step === 1 && selectedServiceIds.length > 0) ||
    step === 2 ||
    (step === 3 && Boolean(selectedSlot));

  const primaryCtaLabel =
    step === 1
      ? "Escolher profissional"
      : step === 2
      ? "Ver horários livres"
      : step === 3
      ? "Revisar e confirmar"
      : "";

  function handlePrimaryAdvance() {
    if (step === 1 && selectedServiceIds.length > 0) goToStep(2);
    else if (step === 2) goToStep(3);
    else if (step === 3 && selectedSlot) goToStep(4);
  }

  return (
    <div ref={wizardTopRef} id="agendar" className="grid gap-6 lg:grid-cols-12">
      {/* COLUNA PRINCIPAL — FLUXO 4 PASSOS */}
      <div className="min-w-0 lg:col-span-8">
        <div className="overflow-hidden rounded-2xl border border-wl-border bg-wl-surface p-4 sm:p-7">
          {/* Stepper Horizontal Limpo */}
          <nav aria-label="Etapas do agendamento" className="mb-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold tracking-tight sm:text-2xl">
                {step === 1 && "Escolha os serviços"}
                {step === 2 && "Selecione o profissional"}
                {step === 3 && "Escolha data e horário"}
                {step === 4 && "Finalize sua reserva"}
              </h2>
              <span className="shrink-0 text-xs font-medium tabular-nums text-wl-muted">
                Etapa {step} de 4
              </span>
            </div>

            <ol className="mt-4 grid grid-cols-4 gap-1.5 sm:gap-2">
              {[
                { n: 1 as const, label: "Serviços" },
                { n: 2 as const, label: "Profissional" },
                { n: 3 as const, label: "Horário" },
                { n: 4 as const, label: "Confirmar" },
              ].map((item) => {
                const active = step === item.n;
                const done = step > item.n;
                return (
                  <li key={item.n} className="min-w-0">
                    <button
                      type="button"
                      disabled={item.n > step}
                      aria-current={active ? "step" : undefined}
                      onClick={() => item.n < step && goToStep(item.n)}
                      className="group flex w-full min-w-0 flex-col items-start gap-1.5 text-left disabled:cursor-default"
                    >
                      <div
                        className={`h-1 w-full rounded-full transition-all duration-300 ${
                          active
                            ? "bg-wl-primary"
                            : done
                            ? "bg-wl-primary/60 group-hover:bg-wl-primary"
                            : "bg-wl-border"
                        }`}
                      />
                      <span
                        className={`w-full truncate text-[10px] font-medium transition-colors sm:text-[11px] ${
                          active
                            ? "text-wl-text"
                            : done
                            ? "text-wl-muted group-hover:text-wl-text"
                            : "text-wl-muted/60"
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* ================================================================ */}
          {/* PASSO 1: SERVIÇOS                                                */}
          {/* ================================================================ */}
          {step === 1 && (
            <div className="animate-fade-in">
              {categories.length > 2 && (
                <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
                  {categories.map((cat) => {
                    const isSelected = categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                          isSelected
                            ? "bg-wl-primary text-wl-primary-fg shadow-sm"
                            : "border border-wl-border bg-wl-bg text-wl-muted hover:border-wl-border-strong hover:text-wl-text"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="space-y-3">
                {filteredServices.map((svc) => {
                  const checked = selectedServiceIds.includes(svc.id);
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleService(svc.id)}
                      className={`group flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all duration-150 active:scale-[0.995] ${
                        checked
                          ? "border-wl-primary bg-wl-primary-soft"
                          : "border-wl-border bg-wl-bg hover:border-wl-border-strong"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-[15px] font-semibold leading-snug">
                            {svc.name}
                          </span>
                          {svc.isCombo && (
                            <span className="rounded-full bg-wl-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-wl-primary-fg">
                              Combo
                            </span>
                          )}
                          {svc.featured && !svc.isCombo && (
                            <span className="rounded-full border border-wl-primary-border bg-wl-primary-soft px-2 py-0.5 text-[10px] font-semibold text-wl-primary">
                              Mais pedido
                            </span>
                          )}
                        </div>
                        {svc.description && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-wl-muted">
                            {svc.description}
                          </p>
                        )}
                        <div className="mt-3 flex items-center gap-3.5 text-xs">
                          <span className="text-sm font-semibold tabular-nums text-wl-primary">
                            {formatCurrencyBRL(svc.priceCents)}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums text-wl-muted">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDurationHuman(svc.durationMin)}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all ${
                          checked
                            ? "border-wl-primary bg-wl-primary text-wl-primary-fg"
                            : "border-wl-border bg-wl-surface text-wl-muted group-hover:border-wl-border-strong group-hover:text-wl-text"
                        }`}
                      >
                        {checked ? (
                          <Check className="h-4 w-4 stroke-[2.5]" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* PASSO 2: PROFISSIONAL                                            */}
          {/* ================================================================ */}
          {step === 2 && (
            <div className="animate-fade-in space-y-3">
              <button
                type="button"
                aria-pressed={selectedBarberId === "ANY"}
                onClick={() => {
                  setSelectedBarberId("ANY");
                  goToStep(3);
                }}
                className={`group flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all duration-150 ${
                  selectedBarberId === "ANY"
                    ? "border-wl-primary bg-wl-primary-soft"
                    : "border-wl-border bg-wl-bg hover:border-wl-border-strong"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-wl-primary text-wl-primary-fg shadow-sm">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-heading text-[15px] font-semibold">
                      Qualquer profissional disponível
                    </p>
                    <p className="mt-0.5 text-xs text-wl-muted">
                      Libera a grade completa com o próximo horário mais rápido
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-wl-muted transition group-hover:translate-x-0.5 group-hover:text-wl-text" />
              </button>

              {barbers.map((barber) => {
                const active = selectedBarberId === barber.id;
                return (
                  <button
                    key={barber.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedBarberId(barber.id);
                      goToStep(3);
                    }}
                    className={`group flex w-full items-center justify-between gap-4 rounded-2xl border p-4 text-left transition-all duration-150 ${
                      active
                        ? "border-wl-primary bg-wl-primary-soft"
                        : "border-wl-border bg-wl-bg hover:border-wl-border-strong"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      {barber.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={barber.avatarUrl}
                          alt={barber.name}
                          className={`h-14 w-14 shrink-0 rounded-2xl object-cover object-top transition ${
                            active ? "ring-2 ring-wl-primary" : "ring-1 ring-wl-border"
                          }`}
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-wl-border bg-wl-surface font-heading text-base font-semibold text-wl-primary">
                          {barber.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-heading text-[15px] font-semibold">
                          {barber.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-wl-muted">
                          {barber.specialty}
                        </p>
                        {barber.nextSlotLabel && (
                          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Próximo: {barber.nextSlotLabel}
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-wl-muted transition group-hover:translate-x-0.5 group-hover:text-wl-text" />
                  </button>
                );
              })}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-wl-muted transition hover:text-wl-text"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Voltar aos serviços
                </button>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* PASSO 3: DATA E HORÁRIOS AGRUPADOS POR TURNO                     */}
          {/* ================================================================ */}
          {step === 3 && (
            <div className="animate-fade-in">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-wl-muted">
                  <Calendar className="h-3.5 w-3.5 text-wl-primary" />
                  Selecione a data
                </span>
                <span className="text-[11px] text-wl-muted">
                  Próximos 14 dias
                </span>
              </div>

              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
                {dateOptions.map((d) => {
                  const active = selectedDate === d.dateStr;
                  return (
                    <button
                      key={d.dateStr}
                      type="button"
                      disabled={!d.isShopOpen}
                      onClick={() => {
                        setSelectedDate(d.dateStr);
                        setSelectedSlot(null);
                      }}
                      className={`flex min-w-[68px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 text-center transition-all ${
                        !d.isShopOpen
                          ? "cursor-not-allowed border-wl-border/50 bg-wl-subtle opacity-40"
                          : active
                          ? "border-wl-primary bg-wl-primary text-wl-primary-fg shadow-sm"
                          : "border-wl-border bg-wl-bg hover:border-wl-border-strong"
                      }`}
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                        {d.labelTop}
                      </span>
                      <span className="mt-1 text-lg font-bold leading-none tabular-nums">
                        {d.labelDay}
                      </span>
                      <span className="mt-1 text-[10px] opacity-75">
                        {d.isShopOpen ? d.labelMonth : "Fechado"}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-wl-muted">
                    Horários disponíveis ({formatDurationHuman(totalDurationMin)})
                  </span>
                  {settings.vipSlotEnabled && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-500">
                      <Crown className="h-3 w-3" />
                      Horário VIP +{settings.vipSlotMarkupPercent}%
                    </span>
                  )}
                </div>

                {loadingSlots ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-12 w-full rounded-xl" />
                      ))}
                    </div>
                  </div>
                ) : slotsReason || slots.length === 0 ? (
                  <div className="rounded-2xl border border-wl-border bg-wl-bg p-6 text-center">
                    <p className="text-sm font-semibold">
                      {slotsReason || "Sem horários livres nesta data"}
                    </p>
                    <p className="mt-1 text-xs text-wl-muted">
                      Experimente o próximo dia disponível ou entre na fila de
                      espera para ser avisado em caso de desistência.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                      <Button
                        type="button"
                        variant="tenant"
                        size="sm"
                        onClick={jumpToNextOpenDate}
                      >
                        Próximo dia livre
                      </Button>
                      <Button
                        type="button"
                        variant="tenantOutline"
                        size="sm"
                        onClick={() => setWaitlistOpen(true)}
                      >
                        <Bell className="h-3.5 w-3.5" />
                        Entrar na lista de espera
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {groupedSlots.map((group) => {
                      const PeriodIcon = group.icon;
                      return (
                        <div key={group.id}>
                          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-wl-muted">
                            <PeriodIcon className="h-3.5 w-3.5 text-wl-primary" />
                            <span>{group.label}</span>
                            <span className="opacity-60">
                              ({group.slots.length})
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {group.slots.map((slot) => {
                              const active = selectedSlot?.time === slot.time;
                              const slotAdjustedPrice = slot.isVip
                                ? servicesSubtotalCents +
                                  Math.round(
                                    servicesSubtotalCents *
                                      (slot.vipMarkupPercent / 100)
                                  )
                                : servicesSubtotalCents;

                              return (
                                <button
                                  key={slot.time}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => setSelectedSlot(slot)}
                                  className={`relative flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-xs font-semibold tabular-nums transition-all active:scale-[0.98] ${
                                    active
                                      ? "border-wl-primary bg-wl-primary text-wl-primary-fg shadow-sm"
                                      : "border-wl-border bg-wl-bg hover:border-wl-border-strong"
                                  }`}
                                >
                                  <span>{slot.time}</span>
                                  {slot.isVip && (
                                    <span
                                      className={`mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-semibold ${
                                        active
                                          ? "opacity-90"
                                          : "text-amber-500"
                                      }`}
                                    >
                                      ★ VIP · {formatCurrencyBRL(slotAdjustedPrice)}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-wl-border pt-4">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-wl-muted transition hover:text-wl-text"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Alterar profissional
                </button>
                <button
                  type="button"
                  onClick={() => setWaitlistOpen(true)}
                  className="text-xs font-medium text-wl-muted underline-offset-4 hover:text-wl-text hover:underline"
                >
                  Não encontrou o horário ideal?
                </button>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* PASSO 4: CHECKOUT, UPSELL E DADOS DO CLIENTE                     */}
          {/* ================================================================ */}
          {step === 4 && selectedSlot && (
            <form
              id="booking-checkout-form"
              onSubmit={handleConfirmBooking}
              className="animate-fade-in space-y-5"
            >
              {submitError && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-400">
                  {submitError}
                </div>
              )}

              {/* Upsell Inteligente de Produtos com foto real */}
              {settings.upsellEnabled &&
                settings.showProducts &&
                products.length > 0 && (
                  <div className="rounded-2xl border border-wl-border bg-wl-bg p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        <ShoppingBag className="h-3.5 w-3.5 text-wl-primary" />
                        Reserve junto para retirar no balcão
                      </span>
                      <span className="text-[11px] text-wl-muted">Opcional</span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {products.slice(0, 2).map((prod) => {
                        const added = selectedProductIds.includes(prod.id);
                        return (
                          <div
                            key={prod.id}
                            className={`flex items-center gap-3 rounded-xl border p-2.5 transition ${
                              added
                                ? "border-wl-primary bg-wl-primary-soft"
                                : "border-wl-border bg-wl-surface"
                            }`}
                          >
                            {prod.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={prod.imageUrl}
                                alt={prod.name}
                                className="h-12 w-12 shrink-0 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-wl-subtle">
                                <ShoppingBag className="h-4 w-4 text-wl-primary" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold">
                                {prod.name}
                              </p>
                              <p className="text-[11px] font-semibold tabular-nums text-wl-primary">
                                + {formatCurrencyBRL(prod.priceCents)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleProduct(prod.id)}
                              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                added
                                  ? "bg-wl-primary text-wl-primary-fg"
                                  : "border border-wl-border bg-wl-bg hover:border-wl-border-strong"
                              }`}
                            >
                              {added ? "Adicionado" : "+ Incluir"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Forma de Pagamento */}
              <div>
                <p className="mb-2.5 text-xs font-semibold text-wl-muted">
                  Como prefere pagar?
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={payMode === "PIX_ONLINE"}
                    onClick={() => setPayMode("PIX_ONLINE")}
                    className={`rounded-2xl border p-4 text-left transition ${
                      payMode === "PIX_ONLINE"
                        ? "border-wl-primary bg-wl-primary-soft"
                        : "border-wl-border bg-wl-bg hover:border-wl-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        <Zap className="h-3.5 w-3.5 text-wl-primary" />
                        Pix Online Agora
                      </span>
                      {settings.onlineDiscountPercent > 0 && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                          -{settings.onlineDiscountPercent}% OFF
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-wl-muted">
                      Gera código Pix instantâneo na confirmação. Check-in sem
                      espera no caixa.
                    </p>
                  </button>

                  {!settings.requireDeposit && (
                    <button
                      type="button"
                      aria-pressed={payMode === "IN_STORE"}
                      onClick={() => setPayMode("IN_STORE")}
                      className={`rounded-2xl border p-4 text-left transition ${
                        payMode === "IN_STORE"
                          ? "border-wl-primary bg-wl-primary-soft"
                          : "border-wl-border bg-wl-bg hover:border-wl-border-strong"
                      }`}
                    >
                      <span className="text-xs font-semibold">
                        Pagar na Barbearia
                      </span>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-wl-muted">
                        Pix, cartão de crédito/débito ou dinheiro ao finalizar
                        o atendimento.
                      </p>
                    </button>
                  )}
                </div>
              </div>

              {/* Dados do Cliente */}
              <div>
                <p className="mb-2.5 text-xs font-semibold text-wl-muted">
                  Seus dados para confirmação
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="client-name"
                      className="mb-1.5 block text-xs font-medium"
                    >
                      Nome completo
                    </label>
                    <Input
                      id="client-name"
                      tenant
                      type="text"
                      required
                      placeholder="Ex: Gabriel Silveira"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="client-whatsapp"
                      className="mb-1.5 block text-xs font-medium"
                    >
                      WhatsApp com DDD
                    </label>
                    <Input
                      id="client-whatsapp"
                      tenant
                      type="tel"
                      required
                      placeholder="(11) 99999-9999"
                      value={clientWhatsapp}
                      onChange={(e) =>
                        setClientWhatsapp(formatWhatsAppBR(e.target.value))
                      }
                    />
                  </div>
                </div>

                {settings.requireFullRegistration && (
                  <div className="mt-3">
                    <label
                      htmlFor="client-cpf"
                      className="mb-1.5 block text-xs font-medium"
                    >
                      CPF (obrigatório nesta unidade)
                    </label>
                    <Input
                      id="client-cpf"
                      tenant
                      type="text"
                      required
                      placeholder="000.000.000-00"
                      value={clientCpf}
                      onChange={(e) => setClientCpf(formatCpfCnpj(e.target.value))}
                    />
                  </div>
                )}
              </div>

              {/* Política Transparente */}
              <div className="flex items-start gap-2.5 rounded-xl border border-wl-border bg-wl-bg p-3.5 text-[11px] leading-relaxed text-wl-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-wl-primary" />
                <span>
                  Cancelamento gratuito até{" "}
                  <strong className="text-wl-text">
                    {settings.cancelPolicyHours}h antes
                  </strong>{" "}
                  do horário. Em reservas pré-pagas com falta sem aviso,{" "}
                  {settings.noShowRetentionPercent}% cobre o horário reservado e
                  o restante vira crédito automático na loja.
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-wl-border pt-4">
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-wl-muted transition hover:text-wl-text"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Alterar horário
                </button>
                <Button
                  type="submit"
                  variant="tenant"
                  size="lg"
                  disabled={submitting}
                  className="lg:hidden"
                >
                  {submitting
                    ? "Confirmando..."
                    : `Confirmar · ${formatCurrencyBRL(finalTotalCents)}`}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* COLUNA LATERAL DESKTOP — RESUMO STICKY (FRESHA / BOULEVARD) */}
      <aside className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-24 rounded-2xl border border-wl-border bg-wl-surface p-5">
          <div className="flex items-center justify-between border-b border-wl-border pb-3.5">
            <h3 className="font-heading text-base font-semibold">
              Resumo da reserva
            </h3>
            {totalDurationMin > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-wl-subtle px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-wl-muted">
                <Clock className="h-3 w-3 text-wl-primary" />
                {formatDurationHuman(totalDurationMin)}
              </span>
            )}
          </div>

          {selectedServices.length === 0 ? (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-wl-subtle text-wl-muted">
                <Scissors className="h-5 w-5" />
              </div>
              <p className="mt-3 text-xs font-medium text-wl-text">
                Nenhum serviço selecionado
              </p>
              <p className="mt-1 text-[11px] text-wl-muted">
                Toque nos serviços ao lado para montar seu atendimento.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              {/* Serviços */}
              <div className="space-y-2">
                {selectedServices.map((svc) => (
                  <div
                    key={svc.id}
                    className="flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-medium leading-snug">{svc.name}</p>
                      <p className="text-[11px] text-wl-muted">
                        {formatDurationHuman(svc.durationMin)}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {formatCurrencyBRL(svc.priceCents)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Produtos reservados */}
              {selectedProducts.length > 0 && (
                <div className="space-y-1.5 border-t border-wl-border pt-3">
                  {selectedProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-wl-muted">
                        + {prod.name}
                      </span>
                      <span className="shrink-0 font-medium tabular-nums">
                        {formatCurrencyBRL(prod.priceCents)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Profissional e Horário */}
              {(step >= 2 || selectedSlot) && (
                <div className="space-y-2 border-t border-wl-border pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-wl-muted">Profissional</span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      {selectedBarberObj?.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedBarberObj.avatarUrl}
                          alt={selectedBarberObj.name}
                          className="h-5 w-5 rounded-full object-cover object-top"
                        />
                      ) : (
                        <UserCheck className="h-3.5 w-3.5 text-wl-primary" />
                      )}
                      {selectedBarberId === "ANY"
                        ? selectedSlot?.recommendedBarberName || "Próximo livre"
                        : selectedBarberObj?.name}
                    </span>
                  </div>

                  {selectedSlot && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-wl-muted">Data e hora</span>
                      <span className="font-semibold tabular-nums">
                        {selectedDate.split("-").reverse().slice(0, 2).join("/")} às{" "}
                        {selectedSlot.time}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Totais */}
              <div className="space-y-1.5 border-t border-wl-border pt-3 text-xs">
                {vipAddonCents > 0 && (
                  <div className="flex justify-between text-amber-500">
                    <span>Horário VIP (+{selectedSlot?.vipMarkupPercent}%)</span>
                    <span className="font-semibold tabular-nums">
                      + {formatCurrencyBRL(vipAddonCents)}
                    </span>
                  </div>
                )}
                {step === 4 && pixDiscountCents > 0 && (
                  <div className="flex justify-between text-emerald-500">
                    <span>Desconto Pix ({settings.onlineDiscountPercent}%)</span>
                    <span className="font-semibold tabular-nums">
                      - {formatCurrencyBRL(pixDiscountCents)}
                    </span>
                  </div>
                )}
                <div className="flex items-baseline justify-between pt-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-wl-muted">
                    Total estimado
                  </span>
                  <span className="text-xl font-bold tabular-nums text-wl-primary">
                    {formatCurrencyBRL(
                      step === 4
                        ? finalTotalCents
                        : servicesSubtotalCents + vipAddonCents + upsellSubtotalCents
                    )}
                  </span>
                </div>
              </div>

              {/* CTA Principal Desktop */}
              <div className="pt-2">
                {step < 4 ? (
                  <Button
                    type="button"
                    variant="tenant"
                    size="lg"
                    disabled={!canProceed}
                    onClick={handlePrimaryAdvance}
                    className="w-full"
                  >
                    {primaryCtaLabel}
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    form="booking-checkout-form"
                    variant="tenant"
                    size="lg"
                    disabled={submitting}
                    className="w-full"
                  >
                    {submitting ? "Confirmando reserva..." : "Confirmar agendamento"}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* STICKY BOTTOM SUMMARY BAR (MOBILE — PADRÃO FRESHA / BOOKSY) */}
      {selectedServices.length > 0 && step < 4 && (
        <div className="animate-slide-up fixed inset-x-0 bottom-0 z-30 border-t border-wl-border bg-wl-surface/95 px-4 py-3 shadow-2xl backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-wl-muted">
                {selectedServices.length}{" "}
                {selectedServices.length === 1 ? "serviço" : "serviços"} ·{" "}
                {formatDurationHuman(totalDurationMin)}
              </p>
              <p className="text-lg font-bold leading-tight tabular-nums text-wl-primary">
                {formatCurrencyBRL(
                  servicesSubtotalCents + vipAddonCents + upsellSubtotalCents
                )}
              </p>
            </div>
            <Button
              type="button"
              variant="tenant"
              size="lg"
              disabled={!canProceed}
              onClick={handlePrimaryAdvance}
              className="shrink-0"
            >
              {primaryCtaLabel}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* MODAL DE LISTA DE ESPERA */}
      <Modal
        open={waitlistOpen}
        onClose={() => setWaitlistOpen(false)}
        title="Entrar na lista de espera"
        description="Se algum cliente cancelar neste dia, avisamos você imediatamente pelo WhatsApp."
        tenant
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const link = settings.whatsapp
              ? toWhatsAppLink(
                  settings.whatsapp,
                  `Olá! Gostaria de entrar na lista de espera para ${selectedDate
                    .split("-")
                    .reverse()
                    .join("/")} na ${tenantName}. Nome: ${waitlistName} (${waitlistPhone}).`
                )
              : null;
            setWaitlistOpen(false);
            toast({
              title: "Você entrou na lista de espera",
              description: "Nossa equipe avisará assim que surgir uma vaga.",
            });
            if (link) window.open(link, "_blank", "noopener,noreferrer");
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-medium">Seu nome</label>
            <Input
              tenant
              required
              placeholder="Ex: Lucas Oliveira"
              value={waitlistName}
              onChange={(e) => setWaitlistName(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">
              WhatsApp com DDD
            </label>
            <Input
              tenant
              required
              placeholder="(11) 99999-9999"
              value={waitlistPhone}
              onChange={(e) => setWaitlistPhone(formatWhatsAppBR(e.target.value))}
            />
          </div>
          <Button type="submit" variant="tenant" size="lg" className="w-full">
            <Bell className="h-4 w-4" />
            Solicitar aviso de vaga
          </Button>
        </form>
      </Modal>
    </div>
  );
}
