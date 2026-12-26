"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import type { SaasPlanFeatures } from "@/lib/db/schema";
import { formatCurrencyBRL } from "@/lib/formatters/br";
import { Switch } from "@/components/ui/switch";

interface PlanItem {
  id: string;
  code: string;
  name: string;
  description: string;
  priceCents: number;
  maxBarbers: number;
  features: SaasPlanFeatures;
}

export function PricingSection({ plans }: { plans: PlanItem[] }) {
  const [annual, setAnnual] = React.useState(true);
  const [whiteLabelAppAddon, setWhiteLabelAppAddon] = React.useState(false);

  return (
    <section id="precos" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
          Planos e Preços
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
          Planos transparentes, sem taxa sobre seus atendimentos no balcão.
        </h2>
        <p className="mt-3 text-sm text-stone-600">
          7 dias grátis sem cartão de crédito. Mude de plano ou cancele quando
          quiser.
        </p>

        {/* Toggle Mensal vs Anual */}
        <div className="mt-7 inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white p-1 shadow-soft-sm">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`rounded-full px-5 py-2 text-xs font-semibold transition ${
              !annual
                ? "bg-stone-950 text-white"
                : "text-stone-600 hover:text-stone-950"
            }`}
          >
            Mensal
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold transition ${
              annual
                ? "bg-stone-950 text-white"
                : "text-stone-600 hover:text-stone-950"
            }`}
          >
            Anual
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-stone-950">
              -20%
            </span>
          </button>
        </div>

        {/* Add-on Switch */}
        <div className="mt-5 flex justify-center">
          <div className="inline-flex items-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-2.5 text-left text-xs text-stone-700 shadow-soft-sm">
            <Switch
              checked={whiteLabelAppAddon}
              onCheckedChange={setWhiteLabelAppAddon}
              ariaLabel="Incluir domínio próprio nos planos iniciais"
            />
            <span>
              Incluir <strong className="text-stone-950">Domínio Próprio</strong>{" "}
              nos planos iniciais (+R$ 49/mês · já incluso no Premium)
            </span>
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isFeatured = plan.code === "PREMIUM";
          const basePrice = annual
            ? Math.round(plan.priceCents * 0.8)
            : plan.priceCents;
          const addonCents =
            whiteLabelAppAddon && !plan.features.customDomain ? 4900 : 0;
          const displayPrice = basePrice + addonCents;

          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-3xl border p-7 transition ${
                isFeatured
                  ? "border-stone-950 bg-stone-950 text-white shadow-soft-lg"
                  : "border-stone-200/90 bg-white text-stone-950 shadow-soft-sm"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  {isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-semibold text-stone-950">
                      <Sparkles className="h-3 w-3" />
                      Mais completo
                    </span>
                  )}
                </div>
                <p
                  className={`mt-1.5 text-xs leading-relaxed ${
                    isFeatured ? "text-stone-300" : "text-stone-500"
                  }`}
                >
                  {plan.description}
                </p>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight tabular-nums">
                    {formatCurrencyBRL(displayPrice)}
                  </span>
                  <span
                    className={`text-xs ${
                      isFeatured ? "text-stone-400" : "text-stone-500"
                    }`}
                  >
                    /mês
                  </span>
                </div>
                {annual && (
                  <p
                    className={`mt-1 text-[11px] font-medium tabular-nums ${
                      isFeatured ? "text-amber-300" : "text-emerald-700"
                    }`}
                  >
                    Economia de{" "}
                    {formatCurrencyBRL((plan.priceCents - basePrice) * 12)} por
                    ano
                  </p>
                )}

                <ul
                  className={`mt-6 space-y-2.5 border-t pt-6 text-xs ${
                    isFeatured
                      ? "border-white/10 text-stone-200"
                      : "border-stone-100 text-stone-700"
                  }`}
                >
                  <li className="flex items-center gap-2.5">
                    <Check
                      className={`h-4 w-4 shrink-0 ${
                        isFeatured ? "text-amber-400" : "text-emerald-600"
                      }`}
                    />
                    {plan.maxBarbers >= 999
                      ? "Profissionais ilimitados"
                      : `Até ${plan.maxBarbers} profissionais na agenda`}
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check
                      className={`h-4 w-4 shrink-0 ${
                        isFeatured ? "text-amber-400" : "text-emerald-600"
                      }`}
                    />
                    Vitrine de agendamento 24h com a sua marca
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check
                      className={`h-4 w-4 shrink-0 ${
                        isFeatured ? "text-amber-400" : "text-emerald-600"
                      }`}
                    />
                    Desconto Pix Online e Proteção Antifalta
                  </li>
                  {plan.features.financialModule && (
                    <li className="flex items-center gap-2.5">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isFeatured ? "text-amber-400" : "text-emerald-600"
                        }`}
                      />
                      Agenda visual, caixa e comissões em tempo real
                    </li>
                  )}
                  {plan.features.loyaltyCard && (
                    <li className="flex items-center gap-2.5">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isFeatured ? "text-amber-400" : "text-emerald-600"
                        }`}
                      />
                      Cartão Fidelidade Digital e reativação de ausentes
                    </li>
                  )}
                  {plan.features.subscriptionClub && (
                    <li className="flex items-center gap-2.5">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isFeatured ? "text-amber-400" : "text-emerald-600"
                        }`}
                      />
                      Clube de Assinatura, Horário VIP e Upsell no checkout
                    </li>
                  )}
                  {(plan.features.customDomain || whiteLabelAppAddon) && (
                    <li className="flex items-center gap-2.5">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isFeatured ? "text-amber-400" : "text-emerald-600"
                        }`}
                      />
                      Domínio próprio e marca 100% exclusiva
                    </li>
                  )}
                </ul>
              </div>

              <Link
                href="/login"
                className={`mt-8 inline-flex h-11 w-full items-center justify-center rounded-xl text-xs font-semibold transition ${
                  isFeatured
                    ? "bg-amber-400 text-stone-950 hover:bg-amber-300"
                    : "bg-stone-950 text-white hover:bg-stone-800"
                }`}
              >
                Começar teste grátis
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
