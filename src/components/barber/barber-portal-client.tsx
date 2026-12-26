"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  DollarSign,
  CheckCircle2,
  Clock,
  MessageCircle,
  AlertCircle,
} from "lucide-react";
import {
  formatCurrencyBRL,
  formatDateTimeBR,
  formatTimeBR,
  formatWhatsAppBR,
  formatAppointmentStatusPT,
  formatCommissionStatusPT,
  toWhatsAppLink,
} from "@/lib/formatters/br";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";

interface BarberAppointmentItem {
  id: string;
  clientName: string;
  clientWhatsapp: string;
  startAt: string;
  endAt: string;
  totalDurationMin: number;
  totalPriceCents: number;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "CANCELED";
  serviceNames: string[];
}

interface BarberCommissionItem {
  id: string;
  ruleSnapshot: string;
  grossAmountCents: number;
  commissionAmountCents: number;
  status: "PENDING" | "PAID";
  createdAt: string;
}

export function BarberPortalClient({
  slug,
  tenantName,
  appointments,
  commissions,
}: {
  slug: string;
  tenantName: string;
  appointments: BarberAppointmentItem[];
  commissions: BarberCommissionItem[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = React.useState<"agenda" | "comissoes">("agenda");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const pendingCommissionCents = commissions
    .filter((c) => c.status === "PENDING")
    .reduce((acc, c) => acc + c.commissionAmountCents, 0);

  const paidCommissionCents = commissions
    .filter((c) => c.status === "PAID")
    .reduce((acc, c) => acc + c.commissionAmountCents, 0);

  const nextAppt = appointments.find((a) => a.status === "CONFIRMED");

  async function updateAppointment(
    appt: BarberAppointmentItem,
    status: "COMPLETED" | "NO_SHOW"
  ) {
    setBusyId(appt.id);
    try {
      const res = await fetch(`/api/bookings/${appt.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, status, paymentMethod: "PIX" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Erro ao atualizar",
          description: data.error || "Tente novamente.",
          type: "error",
        });
        setBusyId(null);
        return;
      }

      toast({
        title:
          status === "COMPLETED"
            ? "Atendimento concluído!"
            : "Falta registrada",
        description:
          status === "COMPLETED"
            ? "Sua comissão foi calculada automaticamente."
            : `${appt.clientName} marcado como ausência.`,
      });
      setBusyId(null);
      router.refresh();
    } catch {
      toast({
        title: "Falha de conexão",
        type: "error",
      });
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPIs Rápidos Mobile-First */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-stone-500">
              Agenda
            </CardTitle>
            <Calendar className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-stone-950">
              {appointments.length}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {appointments.filter((a) => a.status === "CONFIRMED").length}{" "}
              pendente(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-stone-500">
              Comissão a Receber
            </CardTitle>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-emerald-700">
              {formatCurrencyBRL(pendingCommissionCents)}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Atualizado em tempo real
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-stone-500">
              Já Recebido
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-stone-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tabular-nums text-stone-950">
              {formatCurrencyBRL(paidCommissionCents)}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {commissions.length} lançamento(s)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Destaque Próximo Cliente na Cadeira */}
      {nextAppt && (
        <div className="rounded-2xl border border-stone-900 bg-stone-950 p-5 text-white shadow-soft-md">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                <Clock className="h-3 w-3" />
                Próximo atendimento · {formatTimeBR(nextAppt.startAt)}
              </span>
              <h2 className="mt-2.5 text-xl font-semibold">
                {nextAppt.clientName}
              </h2>
              <p className="mt-0.5 text-xs text-stone-300">
                {nextAppt.serviceNames.join(" + ") || "Serviço agendado"} ·{" "}
                {nextAppt.totalDurationMin} min ·{" "}
                <span className="font-semibold text-amber-300 tabular-nums">
                  {formatCurrencyBRL(nextAppt.totalPriceCents)}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={toWhatsAppLink(
                  nextAppt.clientWhatsapp,
                  `Olá ${nextAppt.clientName}! Tudo certo para o seu horário na ${tenantName}?`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
                WhatsApp
              </a>
              <Button
                type="button"
                variant="success"
                size="sm"
                disabled={busyId === nextAppt.id}
                onClick={() => updateAppointment(nextAppt, "COMPLETED")}
                className="h-10 px-4"
              >
                <CheckCircle2 className="h-4 w-4" />
                {busyId === nextAppt.id ? "Concluindo..." : "Concluir corte"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Abas Agenda vs Comissões */}
      <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-soft-sm">
        <button
          type="button"
          onClick={() => setTab("agenda")}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            tab === "agenda"
              ? "bg-stone-950 text-white"
              : "text-stone-600 hover:text-stone-950"
          }`}
        >
          Minha Agenda ({appointments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("comissoes")}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
            tab === "comissoes"
              ? "bg-stone-950 text-white"
              : "text-stone-600 hover:text-stone-950"
          }`}
        >
          Extrato de Comissões ({commissions.length})
        </button>
      </div>

      {tab === "agenda" ? (
        <Card>
          <CardHeader>
            <CardTitle>Seus Atendimentos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {appointments.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                Nenhum atendimento agendado no momento.
              </p>
            ) : (
              appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-col gap-3 rounded-xl border border-stone-200/80 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-stone-950">
                        {appt.clientName}
                      </span>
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
                    <p className="mt-1 text-xs font-medium text-stone-700">
                      {appt.serviceNames.join(" + ") || "Serviço"}
                    </p>
                    <p className="mt-0.5 text-xs tabular-nums text-stone-500">
                      {formatDateTimeBR(appt.startAt)} ·{" "}
                      {formatWhatsAppBR(appt.clientWhatsapp)} ·{" "}
                      <strong>{formatCurrencyBRL(appt.totalPriceCents)}</strong>
                    </p>
                  </div>

                  {appt.status === "CONFIRMED" && (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === appt.id}
                        onClick={() => updateAppointment(appt, "NO_SHOW")}
                        className="text-amber-700"
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        Faltou
                      </Button>
                      <Button
                        type="button"
                        variant="success"
                        size="sm"
                        disabled={busyId === appt.id}
                        onClick={() => updateAppointment(appt, "COMPLETED")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Concluir
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Extrato Detalhado de Comissões</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {commissions.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                Conclua atendimentos na sua agenda para acompanhar suas
                comissões aqui.
              </p>
            ) : (
              commissions.map((comm) => (
                <div
                  key={comm.id}
                  className="flex items-center justify-between rounded-xl border border-stone-200/80 p-4 text-xs"
                >
                  <div>
                    <p className="font-semibold text-stone-950">
                      {comm.ruleSnapshot}
                    </p>
                    <p className="mt-0.5 text-stone-500">
                      Valor do atendimento:{" "}
                      <span className="tabular-nums">
                        {formatCurrencyBRL(comm.grossAmountCents)}
                      </span>{" "}
                      · {formatDateTimeBR(comm.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold tabular-nums text-emerald-700">
                      + {formatCurrencyBRL(comm.commissionAmountCents)}
                    </p>
                    <Badge
                      variant={comm.status === "PAID" ? "success" : "warning"}
                    >
                      {formatCommissionStatusPT(comm.status)}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
