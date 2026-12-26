"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import type { SaasPlanFeatures } from "@/lib/db/schema";
import { formatCurrencyBRL } from "@/lib/formatters/br";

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
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C531]/25 px-3.5 py-1 text-xs font-bold text-[#111111]">
          Transparência total • Zero taxa no balcão
        </span>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#111111] sm:text-4xl">
          Planos que se pagam na primeira semana.
        </h2>
        <p className="mt-2 text-sm text-stone-600">
          7 dias grátis sem cartão de crédito. Cancele em 2 cliques quando quiser.
        </p>

        {/* Toggle Mensal vs Anual (-20%) */}
        <div className="mt-6 inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              !annual
                ? "bg-[#111111] text-white"
                : "text-stone-600 hover:text-[#111111]"
            }`}
          >
            Mensal
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              annual
                ? "bg-[#111111] text-white"
                : "text-stone-600 hover:text-[#111111]"
            }`}
          >
            Anual
            <span className="rounded-full bg-[#F5C531] px-2 py-0.5 text-[10px] font-extrabold text-[#111111]">
              -20%
            </span>
          </button>
        </div>

        {/* Toggle Add-on White-Label */}
        <div className="mt-4 flex justify-center">
          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-stone-200 bg-[#F7F6F2] px-4 py-2 text-xs font-medium text-stone-700">
            <input
              type="checkbox"
              checked={whiteLabelAppAddon}
              onChange={(e) => setWhiteLabelAppAddon(e.target.checked)}
              className="h-4 w-4 rounded accent-[#111111]"
            />
            <span>
              Incluir Add-on <strong>Domínio & App com sua Marca</strong> (+R$ 49,00/mês
              nos planos iniciais • incluso no Premium)
            </span>
          </label>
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
                  ? "border-[#111111] bg-[#111111] text-white shadow-2xl"
                  : "border-stone-200 bg-white text-[#111111] shadow-sm"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-extrabold">{plan.name}</h3>
                  {isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C531] px-3 py-1 text-[11px] font-extrabold text-[#111111]">
                      <Sparkles className="h-3 w-3" />
                      Tudo Incluso
                    </span>
                  )}
                </div>
                <p
                  className={`mt-1.5 text-xs ${
                    isFeatured ? "text-stone-300" : "text-stone-500"
                  }`}
                >
                  {plan.description}
                </p>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold tracking-tight">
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
                    className={`mt-1 text-[11px] ${
                      isFeatured ? "text-[#F5C531]" : "text-emerald-700"
                    }`}
                  >
                    Economia anual de{" "}
                    {formatCurrencyBRL((plan.priceCents - basePrice) * 12)}
                  </p>
                )}

                <ul
                  className={`mt-6 space-y-2.5 text-xs ${
                    isFeatured ? "text-stone-200" : "text-stone-700"
                  }`}
                >
                  <li className="flex items-center gap-2">
                    <Check
                      className={`h-4 w-4 shrink-0 ${
                        isFeatured ? "text-[#F5C531]" : "text-emerald-600"
                      }`}
                    />
                    {plan.maxBarbers >= 999
                      ? "Profissionais ilimitados"
                      : `Até ${plan.maxBarbers} profissionais na agenda`}
                  </li>
                  <li className="flex items-center gap-2">
                    <Check
                      className={`h-4 w-4 shrink-0 ${
                        isFeatured ? "text-[#F5C531]" : "text-emerald-600"
                      }`}
                    />
                    Link de Agendamento 24h & White-Label Dinâmico
                  </li>
                  <li className="flex items-center gap-2">
                    <Check
                      className={`h-4 w-4 shrink-0 ${
                        isFeatured ? "text-[#F5C531]" : "text-emerald-600"
                      }`}
                    />
                    Desconto Pix Online & Proteção Antifalta
                  </li>
                  {plan.features.financialModule && (
                    <li className="flex items-center gap-2">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isFeatured ? "text-[#F5C531]" : "text-emerald-600"
                        }`}
                      />
                      Caixa em 2 Toques & Comissão Avulso vs. Clube
                    </li>
                  )}
                  {plan.features.loyaltyCard && (
                    <li className="flex items-center gap-2">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isFeatured ? "text-[#F5C531]" : "text-emerald-600"
                        }`}
                      />
                      Cartão Fidelidade Digital & Alerta de Sumidos
                    </li>
                  )}
                  {plan.features.subscriptionClub && (
                    <li className="flex items-center gap-2">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isFeatured ? "text-[#F5C531]" : "text-emerald-600"
                        }`}
                      />
                      Clube de Assinatura + Horário VIP + Upsell Checkout
                    </li>
                  )}
                  {(plan.features.customDomain || whiteLabelAppAddon) && (
                    <li className="flex items-center gap-2">
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          isFeatured ? "text-[#F5C531]" : "text-emerald-600"
                        }`}
                      />
                      Domínio Próprio & Marca 100% Exclusiva
                    </li>
                  )}
                </ul>
              </div>

              <Link
                href="/login"
                className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-xs font-extrabold transition ${
                  isFeatured
                    ? "bg-[#F5C531] text-[#111111] hover:bg-[#eab822]"
                    : "bg-[#111111] text-white hover:bg-stone-800"
                }`}
              >
                Começar Teste Grátis
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
