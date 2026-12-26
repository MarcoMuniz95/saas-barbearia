"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Wallet,
  Users,
  Palette,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MessageCircle,
  Sparkles,
  TrendingUp,
  CreditCard,
  Banknote,
  Zap,
} from "lucide-react";
import {
  formatCurrencyBRL,
  formatDateTimeBR,
  formatTimeBR,
  formatWhatsAppBR,
  formatAppointmentStatusPT,
  toWhatsAppLink,
} from "@/lib/formatters/br";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  CatalogManager,
  type CatalogServiceItem,
  type CatalogProductItem,
  type CatalogBarberItem,
} from "./catalog-manager";

export interface AdminAppointmentRow {
  id: string;
  barberId: string;
  barberName: string;
  barberAvatar: string;
  clientName: string;
  clientWhatsapp: string;
  startAt: string;
  endAt: string;
  totalDurationMin: number;
  totalPriceCents: number;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCELED";
  paymentMethod: string | null;
  isVipSlot: boolean;
  prepaidStatus: string;
  notes: string;
  serviceNames: string[];
  productNames: string[];
}

export type AdminBarberRow = CatalogBarberItem;
export type AdminServiceRow = CatalogServiceItem;
export type AdminProductRow = CatalogProductItem;

export interface AdminInactiveClientRow {
  id: string;
  name: string;
  whatsapp: string;
  daysSinceVisit: number;
}

const TIMELINE_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

function toSpDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function getSpHourDecimal(iso: string): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const h = parseInt(parts.find((p) => p.type === "hour")?.value || "9", 10) % 24;
  const m = parseInt(parts.find((p) => p.type === "minute")?.value || "0", 10);
  return h + m / 60;
}

export function AdminDashboardClient({
  slug,
  tenantName,
  planName,
  maxBarbers,
  appointments,
  barbers,
  services,
  products,
  inactiveClients,
  totalRevenueCents,
  transactionsCount,
  totalClientsCount,
  activeClubMembersCount,
  initialTab = "agenda",
}: {
  slug: string;
  tenantName: string;
  planName: string;
  maxBarbers: number;
  appointments: AdminAppointmentRow[];
  barbers: AdminBarberRow[];
  services: AdminServiceRow[];
  products: AdminProductRow[];
  inactiveClients: AdminInactiveClientRow[];
  totalRevenueCents: number;
  transactionsCount: number;
  totalClientsCount: number;
  activeClubMembersCount: number;
  initialTab?: "agenda" | "resumo" | "catalogo";
}) {
  const router = useRouter();
  const { toast } = useToast();

  const todayKey = React.useMemo(() => toSpDateKey(new Date()), []);
  const tomorrowKey = React.useMemo(
    () => toSpDateKey(new Date(Date.now() + 24 * 60 * 60 * 1000)),
    []
  );

  const [section, setSection] = React.useState<"agenda" | "resumo" | "catalogo">(
    initialTab
  );

  React.useEffect(() => {
    setSection(initialTab);
  }, [initialTab]);
  const [dateScope, setDateScope] = React.useState<"today" | "tomorrow" | "all">(
    "today"
  );
  const [selectedAppt, setSelectedAppt] =
    React.useState<AdminAppointmentRow | null>(null);
  const [payMethod, setPayMethod] = React.useState<"PIX" | "CARD" | "CASH">(
    "PIX"
  );
  const [updatingStatus, setUpdatingStatus] = React.useState(false);

  const activeBarbers = React.useMemo(
    () => barbers.filter((b) => b.active),
    [barbers]
  );

  const filteredAppointments = React.useMemo(() => {
    if (dateScope === "all") return appointments;
    const target = dateScope === "today" ? todayKey : tomorrowKey;
    return appointments.filter((a) => toSpDateKey(a.startAt) === target);
  }, [appointments, dateScope, todayKey, tomorrowKey]);

  const completedCount = appointments.filter(
    (a) => a.status === "COMPLETED"
  ).length;
  const confirmedCount = appointments.filter(
    (a) => a.status === "CONFIRMED"
  ).length;
  const avgTicketCents =
    appointments.length > 0
      ? Math.round(
          appointments.reduce((s, a) => s + a.totalPriceCents, 0) /
            appointments.length
        )
      : 0;

  async function handleStatusUpdate(
    appt: AdminAppointmentRow,
    nextStatus: "COMPLETED" | "NO_SHOW" | "CANCELED" | "CONFIRMED"
  ) {
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/bookings/${appt.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          status: nextStatus,
          ...(nextStatus === "COMPLETED" ? { paymentMethod: payMethod } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Não foi possível atualizar",
          description: data.error || "Tente novamente.",
          type: "error",
        });
        setUpdatingStatus(false);
        return;
      }

      toast({
        title:
          nextStatus === "COMPLETED"
            ? "Atendimento concluído e lançado no caixa"
            : `Status alterado para ${formatAppointmentStatusPT(nextStatus)}`,
        description: `${appt.clientName} · ${formatCurrencyBRL(appt.totalPriceCents)}`,
      });
      setSelectedAppt(null);
      setUpdatingStatus(false);
      router.refresh();
    } catch {
      toast({
        title: "Erro de conexão",
        description: "Verifique sua conexão e tente novamente.",
        type: "error",
      });
      setUpdatingStatus(false);
    }
  }

  function statusStyles(status: AdminAppointmentRow["status"]) {
    switch (status) {
      case "COMPLETED":
        return "border-emerald-200 bg-emerald-50/95 text-emerald-950";
      case "CONFIRMED":
        return "border-amber-300/80 bg-amber-50/95 text-stone-950";
      case "NO_SHOW":
      case "CANCELED":
        return "border-red-200 bg-red-50/80 text-red-900 opacity-75";
      default:
        return "border-stone-200 bg-stone-50 text-stone-900";
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Cabeçalho Operacional */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-950">
            Centro de Operação
          </h1>
          <p className="mt-0.5 text-xs text-stone-500">
            Acompanhe a agenda por profissional, faturamento do caixa e retenção
            de clientes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-soft-sm">
            {[
              { id: "agenda" as const, label: "Agenda Visual" },
              { id: "resumo" as const, label: "Financeiro & CRM" },
              { id: "catalogo" as const, label: "Equipe & Catálogo" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  section === tab.id
                    ? "bg-stone-950 text-white"
                    : "text-stone-600 hover:text-stone-950"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            href={`/${slug}/admin/personalizacao`}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-xs font-semibold text-stone-800 shadow-soft-sm transition hover:bg-stone-50"
          >
            <Palette className="h-3.5 w-3.5 text-amber-600" />
            Personalizar Vitrine
          </Link>
        </div>
      </div>

      {/* KPIs Compactos de Topo */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-stone-500">
              Receita em Caixa
            </CardTitle>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-stone-950">
              {formatCurrencyBRL(totalRevenueCents)}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {transactionsCount} lançamento(s) confirmado(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-stone-500">
              Agendamentos
            </CardTitle>
            <Calendar className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-stone-950">
              {appointments.length}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {confirmedCount} agendado(s) · {completedCount} concluído(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-stone-500">
              Ticket Médio
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-sky-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-stone-950">
              {formatCurrencyBRL(avgTicketCents)}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {activeClubMembersCount} assinante(s) no clube
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-stone-500">
              Equipe & Base
            </CardTitle>
            <Users className="h-4 w-4 text-stone-700" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-stone-950">
              {activeBarbers.length} / {maxBarbers >= 999 ? "∞" : maxBarbers}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {totalClientsCount} cliente(s) · Plano {planName}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ================================================================== */}
      {/* VISÃO 1: AGENDA VISUAL MULTI-BARBEIRO (MANGOMINT / SQUIRE)          */}
      {/* ================================================================== */}
      {section === "agenda" && (
        <div className="animate-fade-in space-y-6">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-stone-950">
                  Grade por Profissional
                </h2>
                <p className="text-xs text-stone-500">
                  Clique em qualquer atendimento para concluir, cobrar ou enviar
                  mensagem.
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1">
                {[
                  { id: "today" as const, label: "Hoje" },
                  { id: "tomorrow" as const, label: "Amanhã" },
                  { id: "all" as const, label: "Todos" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDateScope(opt.id)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      dateScope === opt.id
                        ? "bg-white text-stone-950 shadow-sm"
                        : "text-stone-500 hover:text-stone-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {dateScope !== "all" ? (
              <div className="overflow-x-auto">
                <div className="min-w-[720px]">
                  {/* Cabeçalho dos Barbeiros */}
                  <div
                    className="grid border-b border-stone-200/80 bg-stone-50/70"
                    style={{
                      gridTemplateColumns: `72px repeat(${Math.max(
                        1,
                        activeBarbers.length
                      )}, minmax(200px, 1fr))`,
                    }}
                  >
                    <div className="flex items-center justify-center border-r border-stone-200/70 py-3 text-[11px] font-medium text-stone-400">
                      Hora
                    </div>
                    {activeBarbers.map((barber) => {
                      const count = filteredAppointments.filter(
                        (a) => a.barberId === barber.id
                      ).length;
                      return (
                        <div
                          key={barber.id}
                          className="flex items-center gap-2.5 border-r border-stone-200/70 px-4 py-3 last:border-r-0"
                        >
                          {barber.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={barber.avatarUrl}
                              alt={barber.name}
                              className="h-9 w-9 rounded-full object-cover object-top ring-1 ring-stone-200"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-white">
                              {barber.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-stone-900">
                              {barber.name}
                            </p>
                            <p className="text-[11px] text-stone-500">
                              {count}{" "}
                              {count === 1 ? "atendimento" : "atendimentos"}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Corpo da Timeline 09h -> 20h */}
                  <div
                    className="relative grid"
                    style={{
                      gridTemplateColumns: `72px repeat(${Math.max(
                        1,
                        activeBarbers.length
                      )}, minmax(200px, 1fr))`,
                      height: `${TIMELINE_HOURS.length * 80}px`,
                    }}
                  >
                    {/* Coluna de Horas */}
                    <div className="border-r border-stone-200/70 bg-stone-50/40">
                      {TIMELINE_HOURS.map((h) => (
                        <div
                          key={h}
                          className="flex h-20 items-start justify-center border-b border-stone-100 pt-2 text-[11px] font-medium tabular-nums text-stone-400"
                        >
                          {String(h).padStart(2, "0")}:00
                        </div>
                      ))}
                    </div>

                    {/* Colunas por Barbeiro */}
                    {activeBarbers.map((barber) => {
                      const barberAppts = filteredAppointments.filter(
                        (a) => a.barberId === barber.id
                      );
                      return (
                        <div
                          key={barber.id}
                          className="relative border-r border-stone-200/70 last:border-r-0"
                        >
                          {TIMELINE_HOURS.map((h) => (
                            <div
                              key={h}
                              className="h-20 border-b border-stone-100"
                            />
                          ))}

                          {barberAppts.map((appt) => {
                            const startHour = getSpHourDecimal(appt.startAt);
                            const topPx = Math.max(
                              4,
                              (startHour - TIMELINE_HOURS[0]) * 80 + 2
                            );
                            const heightPx = Math.max(
                              64,
                              (appt.totalDurationMin / 60) * 80 - 4
                            );
                            return (
                              <button
                                key={appt.id}
                                type="button"
                                onClick={() => setSelectedAppt(appt)}
                                style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                                className={`absolute inset-x-1.5 z-10 flex flex-col justify-start overflow-hidden rounded-xl border px-2.5 py-2 text-left leading-tight shadow-sm transition hover:shadow-md ${statusStyles(
                                  appt.status
                                )}`}
                              >
                                <div className="flex w-full items-center justify-between gap-1">
                                  <span className="text-[11px] font-bold tabular-nums">
                                    {formatTimeBR(appt.startAt)} –{" "}
                                    {formatTimeBR(appt.endAt)}
                                  </span>
                                  <span className="text-[10px] font-semibold tabular-nums">
                                    {formatCurrencyBRL(appt.totalPriceCents)}
                                  </span>
                                </div>
                                <p className="mt-1 w-full truncate text-xs font-semibold">
                                  {appt.clientName}
                                </p>
                                <p className="mt-0.5 w-full truncate text-[11px] opacity-75">
                                  {appt.serviceNames.join(" + ") || "Atendimento"}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-stone-100 p-4">
                {filteredAppointments.length === 0 ? (
                  <p className="py-10 text-center text-xs text-stone-500">
                    Nenhum agendamento registrado.
                  </p>
                ) : (
                  filteredAppointments.map((appt) => (
                    <button
                      key={appt.id}
                      type="button"
                      onClick={() => setSelectedAppt(appt)}
                      className="flex w-full items-center justify-between gap-4 rounded-xl px-3 py-3.5 text-left transition hover:bg-stone-50"
                    >
                      <div className="flex items-center gap-3">
                        {appt.barberAvatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={appt.barberAvatar}
                            alt={appt.barberName}
                            className="h-10 w-10 rounded-full object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-white">
                            {appt.barberName.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-semibold text-stone-950">
                            {appt.clientName}
                          </p>
                          <p className="text-xs text-stone-500">
                            {appt.serviceNames.join(" + ") || "Serviço"} · com{" "}
                            {appt.barberName}
                          </p>
                          <p className="mt-0.5 text-[11px] tabular-nums text-stone-400">
                            {formatDateTimeBR(appt.startAt)} ·{" "}
                            {formatWhatsAppBR(appt.clientWhatsapp)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold tabular-nums text-stone-950">
                          {formatCurrencyBRL(appt.totalPriceCents)}
                        </p>
                        <Badge
                          variant={
                            appt.status === "COMPLETED"
                              ? "success"
                              : appt.status === "CANCELED" ||
                                appt.status === "NO_SHOW"
                              ? "destructive"
                              : "warning"
                          }
                        >
                          {formatAppointmentStatusPT(appt.status)}
                        </Badge>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ================================================================== */}
      {/* VISÃO 2: FINANCEIRO & REATIVAÇÃO DE CLIENTES                       */}
      {/* ================================================================== */}
      {section === "resumo" && (
        <div className="animate-fade-in grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Desempenho por Profissional</CardTitle>
              <p className="text-xs text-stone-500">
                Volume de atendimentos e faturamento bruto registrado por cadeira.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {barbers.map((barber) => {
                const list = appointments.filter(
                  (a) => a.barberId === barber.id && a.status !== "CANCELED"
                );
                const sumCents = list.reduce(
                  (acc, a) => acc + a.totalPriceCents,
                  0
                );
                const maxCents = Math.max(
                  1,
                  ...barbers.map((b) =>
                    appointments
                      .filter(
                        (a) => a.barberId === b.id && a.status !== "CANCELED"
                      )
                      .reduce((s, a) => s + a.totalPriceCents, 0)
                  )
                );
                const pct = Math.round((sumCents / maxCents) * 100);

                return (
                  <div key={barber.id} className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        {barber.avatarUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={barber.avatarUrl}
                            alt={barber.name}
                            className="h-8 w-8 rounded-full object-cover object-top"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-stone-950">
                            {barber.name}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {list.length} atendimento(s) · Comissão{" "}
                            {barber.commissionType === "PERCENT"
                              ? `${barber.commissionValue}%`
                              : formatCurrencyBRL(barber.commissionValue)}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold tabular-nums text-stone-950">
                        {formatCurrencyBRL(sumCents)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-stone-900 transition-all duration-500"
                        style={{ width: `${Math.max(8, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Clientes para Reativar</CardTitle>
                <Badge variant="warning">
                  {inactiveClients.length} ausente(s)
                </Badge>
              </div>
              <p className="text-xs text-stone-500">
                Clientes sem visita há mais de 30 dias — reconquiste em 1 clique.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {inactiveClients.length === 0 ? (
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-6 text-center text-xs text-stone-500">
                  <Sparkles className="mx-auto mb-2 h-5 w-5 text-emerald-600" />
                  Todos os seus clientes visitaram a unidade nos últimos 30 dias.
                </div>
              ) : (
                inactiveClients.map((client) => (
                  <div
                    key={client.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/80 bg-stone-50/70 p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-stone-950">
                        {client.name}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Última visita há{" "}
                        <strong className="text-amber-700">
                          {client.daysSinceVisit} dias
                        </strong>
                      </p>
                    </div>
                    <a
                      href={toWhatsAppLink(
                        client.whatsapp,
                        `Fala ${client.name.split(" ")[0]}! Faz ${client.daysSinceVisit} dias desde o seu último corte na ${tenantName}. Separamos horários especiais essa semana, quer agendar?`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Reativar
                    </a>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ================================================================== */}
      {/* VISÃO 3: CRUD DE SERVIÇOS, PRODUTOS E EQUIPE                       */}
      {/* ================================================================== */}
      {section === "catalogo" && (
        <CatalogManager
          slug={slug}
          planName={planName}
          maxBarbers={maxBarbers}
          services={services}
          products={products}
          barbers={barbers}
        />
      )}

      {/* DRAWER OPERACIONAL DO AGENDAMENTO */}
      <Drawer
        open={Boolean(selectedAppt)}
        onClose={() => !updatingStatus && setSelectedAppt(null)}
        title={selectedAppt?.clientName || "Detalhes do agendamento"}
        description={
          selectedAppt
            ? `${formatDateTimeBR(selectedAppt.startAt)} · ${selectedAppt.totalDurationMin} min`
            : undefined
        }
      >
        {selectedAppt && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <Badge
                variant={
                  selectedAppt.status === "COMPLETED"
                    ? "success"
                    : selectedAppt.status === "CANCELED" ||
                      selectedAppt.status === "NO_SHOW"
                    ? "destructive"
                    : "warning"
                }
              >
                {formatAppointmentStatusPT(selectedAppt.status)}
              </Badge>
              <span className="text-lg font-bold tabular-nums text-stone-950">
                {formatCurrencyBRL(selectedAppt.totalPriceCents)}
              </span>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-500">Profissional</span>
                <span className="font-semibold text-stone-950">
                  {selectedAppt.barberName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-stone-500">Serviço(s)</span>
                <span className="text-right font-semibold text-stone-950">
                  {selectedAppt.serviceNames.join(" + ") || "Atendimento"}
                </span>
              </div>
              {selectedAppt.productNames.length > 0 && (
                <div className="flex justify-between gap-4">
                  <span className="text-stone-500">Produtos</span>
                  <span className="text-right font-semibold text-stone-950">
                    {selectedAppt.productNames.join(", ")}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-stone-500">WhatsApp</span>
                <span className="font-medium tabular-nums text-stone-950">
                  {formatWhatsAppBR(selectedAppt.clientWhatsapp)}
                </span>
              </div>
              {selectedAppt.notes && (
                <div className="border-t border-stone-200 pt-2 text-stone-600">
                  Obs.: {selectedAppt.notes}
                </div>
              )}
            </div>

            {selectedAppt.status === "CONFIRMED" && (
              <div className="space-y-3 rounded-2xl border border-stone-200 p-4">
                <p className="text-xs font-semibold text-stone-900">
                  Fechar comanda e receber
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "PIX" as const, label: "Pix", icon: Zap },
                    { id: "CARD" as const, label: "Cartão", icon: CreditCard },
                    { id: "CASH" as const, label: "Dinheiro", icon: Banknote },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPayMethod(m.id)}
                        className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs font-semibold transition ${
                          payMethod === m.id
                            ? "border-stone-950 bg-stone-950 text-white"
                            : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {m.label}
                      </button>
                    );
                  })}
                </div>
                <Button
                  type="button"
                  variant="success"
                  size="lg"
                  disabled={updatingStatus}
                  onClick={() => handleStatusUpdate(selectedAppt, "COMPLETED")}
                  className="w-full"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {updatingStatus
                    ? "Registrando..."
                    : `Concluir e lançar ${formatCurrencyBRL(selectedAppt.totalPriceCents)}`}
                </Button>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <a
                href={toWhatsAppLink(
                  selectedAppt.clientWhatsapp,
                  `Olá ${selectedAppt.clientName}! Lembrando do seu horário na ${tenantName} (${formatDateTimeBR(
                    selectedAppt.startAt
                  )}).`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                Enviar mensagem no WhatsApp
              </a>

              {selectedAppt.status === "CONFIRMED" && (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updatingStatus}
                    onClick={() => handleStatusUpdate(selectedAppt, "NO_SHOW")}
                    className="text-amber-700 hover:bg-amber-50"
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    Marcar falta
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updatingStatus}
                    onClick={() => handleStatusUpdate(selectedAppt, "CANCELED")}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancelar
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </main>
  );
}
