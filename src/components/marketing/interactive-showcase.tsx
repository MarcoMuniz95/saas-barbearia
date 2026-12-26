"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  Smartphone,
  TrendingUp,
  CheckCircle2,
  Clock,
  ArrowRight,
  Crown,
} from "lucide-react";

export function InteractiveShowcase() {
  const [mode, setMode] = React.useState<"agenda" | "vitrine">("agenda");

  return (
    <div className="mt-12 overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-soft-lg">
      {/* Barra superior com alternador real */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 bg-[#F7F6F2] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
          <span className="ml-2 hidden text-xs font-medium text-stone-500 sm:inline">
            {mode === "agenda"
              ? "app.barbergestor.com.br/barbearia-vintage/admin"
              : "agendar.barbeariavintage.com.br"}
          </span>
        </div>

        <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setMode("agenda")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === "agenda"
                ? "bg-stone-950 text-white"
                : "text-stone-600 hover:text-stone-950"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            Painel da Barbearia
          </button>
          <button
            type="button"
            onClick={() => setMode("vitrine")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === "vitrine"
                ? "bg-stone-950 text-white"
                : "text-stone-600 hover:text-stone-950"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Vitrine do Cliente
          </button>
        </div>
      </div>

      {/* MODO 1: AGENDA OPERACIONAL MULTI-BARBEIRO */}
      {mode === "agenda" ? (
        <div className="animate-fade-in grid gap-6 p-5 lg:grid-cols-12 lg:p-7">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-stone-950">
                  Agenda de hoje · Por profissional
                </h2>
                <p className="text-xs text-stone-500">
                  Visão limpa de cada cadeira com confirmação instantânea via
                  Pix e WhatsApp.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <TrendingUp className="h-3.5 w-3.5" />
                88% de ocupação hoje
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  name: "Mestre Rafael",
                  avatar: "/images/barber-rafael.jpg",
                  slots: [
                    {
                      time: "10:00",
                      client: "Gabriel Silveira",
                      service: "Combo Gentleman",
                      status: "done",
                      price: "R$ 125",
                    },
                    {
                      time: "14:30",
                      client: "Felipe Andrade",
                      service: "Corte Executivo",
                      status: "confirmed",
                      price: "R$ 75",
                    },
                  ],
                },
                {
                  name: "Mateus Ferraz",
                  avatar: "/images/barber-mateus.jpg",
                  slots: [
                    {
                      time: "11:00",
                      client: "Bruno Rezende",
                      service: "Barba na Toalha",
                      status: "done",
                      price: "R$ 60",
                    },
                    {
                      time: "15:00",
                      client: "Marcelo Tavares",
                      service: "Corte Executivo",
                      status: "confirmed",
                      price: "R$ 75",
                    },
                  ],
                },
                {
                  name: "Eduardo Nogueira",
                  avatar: "/images/barber-eduardo.jpg",
                  slots: [
                    {
                      time: "10:30",
                      client: "Lucas Mendonça",
                      service: "Barboterapia",
                      status: "done",
                      price: "R$ 65",
                    },
                    {
                      time: "18:30",
                      client: "André Camargo",
                      service: "Horário VIP",
                      status: "vip",
                      price: "R$ 90",
                    },
                  ],
                },
              ].map((barber) => (
                <div
                  key={barber.name}
                  className="rounded-2xl border border-stone-200/80 bg-[#FAF9F6] p-3"
                >
                  <div className="mb-3 flex items-center gap-2 border-b border-stone-200/70 pb-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={barber.avatar}
                      alt={barber.name}
                      className="h-8 w-8 rounded-full object-cover object-top"
                    />
                    <span className="truncate text-xs font-semibold text-stone-900">
                      {barber.name}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {barber.slots.map((slot) => (
                      <div
                        key={slot.time + slot.client}
                        className={`rounded-xl border p-2.5 text-xs ${
                          slot.status === "done"
                            ? "border-emerald-200 bg-emerald-50/80"
                            : slot.status === "vip"
                            ? "border-amber-300 bg-amber-50"
                            : "border-stone-200 bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold tabular-nums">
                          <span>{slot.time}</span>
                          <span>{slot.price}</span>
                        </div>
                        <p className="mt-1 truncate font-medium text-stone-900">
                          {slot.client}
                        </p>
                        <p className="truncate text-[11px] text-stone-500">
                          {slot.service}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200/80 bg-[#FAF9F6] p-5 lg:col-span-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Fechamento do Dia
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-stone-200/80 bg-white p-3">
                  <p className="text-[11px] text-stone-500">Faturamento</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-stone-950">
                    R$ 1.840
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200/80 bg-white p-3">
                  <p className="text-[11px] text-stone-500">Ticket Médio</p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-stone-950">
                    R$ 76,60
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-stone-200/80 bg-white p-3.5 text-xs">
                <p className="font-semibold text-stone-900">
                  Comissões fechadas automaticamente
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-stone-500">
                  Cada corte concluído atualiza o caixa, o extrato do barbeiro e
                  o cartão fidelidade do cliente em tempo real.
                </p>
              </div>
            </div>

            <Link
              href="/barbearia-vintage/admin"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-stone-950 text-xs font-semibold text-white transition hover:bg-stone-800"
            >
              Explorar painel ao vivo
              <ArrowRight className="h-3.5 w-3.5 text-amber-400" />
            </Link>
          </div>
        </div>
      ) : (
        /* MODO 2: COMPARAÇÃO DAS 2 VITRINES WHITE-LABEL REAIS */
        <div className="animate-fade-in grid gap-5 p-5 md:grid-cols-2 lg:p-7">
          {/* Card Vintage */}
          <div className="overflow-hidden rounded-2xl border border-stone-800 bg-[#0C0B09] text-stone-100">
            <div className="relative h-40 w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/vintage-banner.jpg"
                alt="Barbearia Vintage 1920"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B09] via-[#0C0B09]/40 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-semibold text-[#0B0A09]">
                    <Crown className="h-3 w-3" />
                    Escuro & Dourado
                  </span>
                  <h3 className="mt-1.5 font-heading text-xl font-semibold">
                    Barbearia Vintage 1920
                  </h3>
                </div>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#161411] p-3 text-xs">
                <div>
                  <p className="font-semibold">Combo Gentleman</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-stone-400">
                    <Clock className="h-3 w-3" /> 1h30 · Corte + Barba Real
                  </p>
                </div>
                <span className="font-bold tabular-nums text-[#D4AF37]">
                  R$ 125,00
                </span>
              </div>
              <Link
                href="/barbearia-vintage"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-xs font-semibold text-[#0B0A09] transition hover:bg-[#c5a028]"
              >
                Abrir vitrine Barbearia Vintage
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Card Corte Urbano */}
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-[#F8FAFC] text-slate-900">
            <div className="relative h-40 w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/urbano-banner.jpg"
                alt="Corte Urbano Studio"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#F8FAFC] via-[#F8FAFC]/30 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1D4ED8] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                  <CheckCircle2 className="h-3 w-3" />
                  Claro & Minimalista
                </span>
                <h3 className="mt-1.5 text-xl font-semibold text-slate-950">
                  Corte Urbano Studio
                </h3>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-950">
                    Fade Urbano (Low / Mid / High)
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                    <Clock className="h-3 w-3" /> 30 min · Navalha + Textura
                  </p>
                </div>
                <span className="font-bold tabular-nums text-[#1D4ED8]">
                  R$ 60,00
                </span>
              </div>
              <Link
                href="/corte-urbano"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] text-xs font-semibold text-white transition hover:bg-blue-800"
              >
                Abrir vitrine Corte Urbano
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
