import Link from "next/link";
import { eq } from "drizzle-orm";
import {
  Scissors,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Crown,
  CalendarX2,
  MessageSquareWarning,
  TrendingDown,
  Coins,
  Zap,
  ShoppingBag,
  Award,
  BellRing,
  AlertCircle,
} from "lucide-react";
import { withSuperAdminContext } from "@/lib/db/tenant-context";
import { tenants, tenantSettings, saasPlans } from "@/lib/db/schema";
import { PricingSection } from "@/components/marketing/pricing-section";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { demoTenants, plans } = await withSuperAdminContext(async (tx) => {
    const allPlans = await tx.select().from(saasPlans);
    const allTenants = await tx
      .select({
        tenant: tenants,
        settings: tenantSettings,
        plan: saasPlans,
      })
      .from(tenants)
      .innerJoin(tenantSettings, eq(tenants.id, tenantSettings.tenantId))
      .innerJoin(saasPlans, eq(tenants.saasPlanId, saasPlans.id));

    return { demoTenants: allTenants, plans: allPlans };
  });

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#111111]">
      {/* Header Editorial Clean */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#111111] text-[#F5C531]">
              <Scissors className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">
              barber<span className="text-amber-500">GESTOR</span>
            </span>
          </div>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-stone-600 md:flex">
            <a href="#dores" className="hover:text-[#111111]">
              Por que usar
            </a>
            <a href="#alavancas" className="hover:text-[#111111]">
              Alta Performance
            </a>
            <a href="#demos" className="hover:text-[#111111]">
              Vitrines White-Label
            </a>
            <a href="#precos" className="hover:text-[#111111]">
              Preços
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/super-admin"
              className="hidden items-center gap-1 rounded-full border border-stone-200 bg-[#F7F6F2] px-3.5 py-2 text-xs font-bold text-stone-800 hover:bg-stone-200/60 sm:inline-flex"
            >
              <Crown className="h-3.5 w-3.5 text-amber-600" />
              Super Admin
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-white transition hover:bg-stone-800"
            >
              Entrar / Testar Grátis
            </Link>
          </div>
        </div>
      </header>

      {/* Hero de Alta Conversão */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-[#F5C531]/25 px-4 py-1 text-xs font-bold text-[#111111]">
            <Sparkles className="h-3.5 w-3.5" />
            Chega de agenda de cabeça • 100% White-Label com a sua marca
          </div>

          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-[#111111] sm:text-5xl lg:text-6xl">
            Sistema para barbearia: tudo que o seu negócio precisa em um só lugar.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base text-stone-600 sm:text-lg">
            Agenda 24h que se preenche sozinha, WhatsApp que confirma por você,
            dinheiro visível no caixa e comissão fechada sem discussão — com a
            identidade visual exclusiva da sua barbearia.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#demos"
              className="inline-flex items-center gap-2 rounded-full bg-[#111111] px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-stone-800"
            >
              Testar Barbearias Ao Vivo
              <ArrowRight className="h-4 w-4 text-[#F5C531]" />
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3.5 text-sm font-bold text-[#111111] transition hover:bg-stone-100"
            >
              Alternar nos 4 Perfis RBAC
            </Link>
          </div>

          <p className="mt-3 text-xs text-stone-500">
            7 dias grátis, sem cartão • Zero taxa nossa no dinheiro e maquininha do balcão
          </p>
        </div>

        {/* Mockup Browser-Framed: Centro de Comando · Hoje */}
        <div className="mt-12 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-stone-100 bg-[#F7F6F2] px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
            </div>
            <div className="rounded-lg border border-stone-200 bg-white px-8 py-1 text-[11px] font-medium text-stone-500">
              app.barbergestor.com.br/barbearia-vintage/admin
            </div>
            <span className="text-[11px] font-bold text-emerald-700">
              ● PostgreSQL RLS Ativo
            </span>
          </div>

          <div className="grid gap-6 p-5 lg:grid-cols-12 lg:p-7">
            {/* Sidebar Mockup */}
            <div className="hidden space-y-1.5 border-r border-stone-100 pr-4 lg:col-span-3 lg:block">
              {[
                { name: "Centro de Comando", active: true },
                { name: "Agenda Operacional", active: false },
                { name: "Personalização White-Label", active: false },
                { name: "Clientes & Fidelidade", active: false },
                { name: "Clube de Assinatura", active: false },
                { name: "Caixa & Comissões", active: false },
              ].map((nav) => (
                <div
                  key={nav.name}
                  className={`rounded-xl px-3.5 py-2.5 text-xs font-bold ${
                    nav.active
                      ? "bg-[#111111] text-white"
                      : "text-stone-500"
                  }`}
                >
                  {nav.name}
                </div>
              ))}
            </div>

            {/* Conteúdo Centro de Comando */}
            <div className="lg:col-span-9">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold">
                  Centro de comando · hoje
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Clientes sumidos &gt; 30 dias: 3 — reativar no WhatsApp
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "FATURAMENTO HOJE", value: "R$ 1.840", sub: "+18% vs sexta passada" },
                  { label: "ATENDIMENTOS", value: "24 cortes", sub: "19 pagos no Pix online" },
                  { label: "TICKET MÉDIO", value: "R$ 76,60", sub: "6 com upsell de pomada" },
                  { label: "OCUPAÇÃO", value: "88%", sub: "Horários VIP esgotados" },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-stone-200/80 bg-[#F7F6F2] p-3.5"
                  >
                    <p className="text-[10px] font-bold tracking-wider text-stone-500">
                      {kpi.label}
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-[#111111]">
                      {kpi.value}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* Mini Gráfico 7 dias com pico Sexta/Sábado em Dourado */}
              <div className="mt-4 rounded-2xl border border-stone-200/80 bg-[#F7F6F2] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-700">
                    Ritmo da Semana (Mapa de Pico)
                  </span>
                  <span className="text-[11px] font-semibold text-amber-700">
                    ★ Sexta e Sábado com Horário VIP ativo
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-7 items-end gap-2 pt-2">
                  {[
                    { day: "Seg", h: "h-10", peak: false },
                    { day: "Ter", h: "h-12", peak: false },
                    { day: "Qua", h: "h-14", peak: false },
                    { day: "Qui", h: "h-16", peak: false },
                    { day: "Sex", h: "h-24", peak: true },
                    { day: "Sáb", h: "h-28", peak: true },
                    { day: "Dom", h: "h-6", peak: false },
                  ].map((bar) => (
                    <div key={bar.day} className="flex flex-col items-center gap-1">
                      <div
                        className={`w-full rounded-t-lg ${bar.h} ${
                          bar.peak ? "bg-[#F5C531]" : "bg-stone-300"
                        }`}
                      />
                      <span className="text-[10px] font-bold text-stone-500">
                        {bar.day}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* As 4 Dores Reais Resolvidas */}
      <section id="dores" className="border-y border-stone-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-600">
              O que resolvemos na prática
            </span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Quatro ralos de dinheiro que fechamos na sua barbearia.
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: CalendarX2,
                title: "Cliente que marca e some",
                pain: "Horário travado, cadeira vazia e ninguém pagou.",
                fix: "Desconto no Pix antecipado + Proteção Antifalta com retenção automática.",
              },
              {
                icon: MessageSquareWarning,
                title: "Agenda espalhada",
                pain: "De cabeça e no WhatsApp — conflito de horário na hora errada.",
                fix: "Link White-Label 24h na bio do Instagram sem o cliente baixar app.",
              },
              {
                icon: TrendingDown,
                title: "Mês bom, mês vazio",
                pain: "Sem previsibilidade, o aluguel chega antes do movimento.",
                fix: "Clube de Assinatura próprio da barbearia com receita recorrente.",
              },
              {
                icon: Coins,
                title: "Comissão que vira briga",
                pain: "Planilha no fim do mês, conta que não fecha e desgaste na equipe.",
                fix: "Extrato aberto em tempo real dividindo corte avulso e corte do clube.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-stone-200 bg-[#F7F6F2] p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#111111] text-[#F5C531]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-stone-500">{item.pain}</p>
                  <p className="mt-3 border-t border-stone-200 pt-3 text-xs font-semibold text-[#111111]">
                    ✓ {item.fix}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6 Alavancas de Alta Performance */}
      <section id="alavancas" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <span className="rounded-full bg-[#F5C531]/30 px-3 py-1 text-xs font-extrabold text-[#111111]">
            6 Alavancas de Receita
          </span>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
            Recursos pensados para aumentar o ticket médio em cada cadeira.
          </h2>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Proteção Antifalta Inteligente",
              sim: "Serviço R$ 75,00 → Retém R$ 22,50 e vira R$ 52,50 em crédito",
              desc: "Se o cliente pré-pago faltar, sua cadeira não sai no zero e o saldo traz o cliente de volta.",
            },
            {
              icon: Zap,
              title: "Desconto Inteligente no Pix Online",
              sim: "-5% online: R$ 75,00 → R$ 71,25 garantido antes do corte",
              desc: "Pequeno incentivo configurável para receber adiantado e zerar os furos na agenda.",
            },
            {
              icon: ShoppingBag,
              title: "Upsell de Produtos no Checkout",
              sim: "Corte + Barba → + Pomada Matte R$ 55,00 [Adicionar em 1 toque]",
              desc: "Sugestão automática de pomada ou óleo antes de finalizar a reserva.",
            },
            {
              icon: Crown,
              title: "Horário VIP (Precificação de Pico)",
              sim: "Sexta 18:30 VIP (+20%): R$ 90,00 vs Terça 14:30: R$ 75,00",
              desc: "Valorize os horários mais disputados da semana com adicional automático opcional.",
            },
            {
              icon: Award,
              title: "Cartão Fidelidade Digital (10 Selos)",
              sim: "9 selos acumulados + 10º corte com estrela de prêmio",
              desc: "Sem papel perdido na carteira: o cliente acompanha quantos selos faltam no celular.",
            },
            {
              icon: BellRing,
              title: "Resumo de Sábado às 20h no WhatsApp",
              sim: "Faturamento, % crescimento, total de cortes e ocupação",
              desc: "Fechamento executivo enviado direto no WhatsApp do dono todo fim de expediente.",
            },
          ].map((lever) => {
            const Icon = lever.icon;
            return (
              <div
                key={lever.title}
                className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm"
              >
                <Icon className="h-5 w-5 text-amber-600" />
                <h3 className="mt-3 text-base font-extrabold">{lever.title}</h3>
                <div className="mt-2 rounded-xl bg-[#F7F6F2] px-3 py-2 text-[11px] font-bold text-[#111111]">
                  {lever.sim}
                </div>
                <p className="mt-2.5 text-xs text-stone-600">{lever.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Vitrines Demo Multi-Tenant Seeded */}
      <section id="demos" className="border-y border-stone-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-600">
              Multi-Tenancy & Motor White-Label Ao Vivo
            </span>
            <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              Teste agora 2 barbearias 100% isoladas com identidades opostas
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Mesmo código, mesmo banco PostgreSQL com RLS — duas experiências visuais
              e regras de negócio completamente independentes.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {demoTenants.map(({ tenant, settings, plan }) => (
              <div
                key={tenant.id}
                className="overflow-hidden rounded-3xl border border-stone-200 shadow-lg transition hover:shadow-xl"
                style={{
                  backgroundColor: settings.bgColor,
                  color: settings.textColor,
                }}
              >
                <div
                  className="h-2.5 w-full"
                  style={{ backgroundColor: settings.primaryColor }}
                />
                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-xs font-extrabold"
                      style={{
                        backgroundColor: settings.primaryColor,
                        color:
                          settings.themeMode === "dark" ? "#0C0B09" : "#FFFFFF",
                      }}
                    >
                      /{tenant.slug}
                    </span>
                    <Badge variant="secondary">
                      Plano {plan.name} • Grade {settings.slotIntervalMin} min
                    </Badge>
                  </div>

                  <h3 className="mt-4 text-2xl font-extrabold">{tenant.name}</h3>
                  <p className="mt-1.5 text-sm opacity-80">{settings.slogan}</p>
                  <p className="mt-3 text-xs opacity-70">📍 {settings.address}</p>

                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <Link
                      href={`/${tenant.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold shadow transition hover:opacity-90"
                      style={{
                        backgroundColor: settings.primaryColor,
                        color:
                          settings.themeMode === "dark" ? "#0C0B09" : "#FFFFFF",
                      }}
                    >
                      Agendar como Cliente
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/${tenant.slug}/admin/personalizacao`}
                      className="inline-flex items-center rounded-full border px-4 py-2.5 text-xs font-bold transition hover:opacity-80"
                      style={{
                        borderColor:
                          settings.themeMode === "dark"
                            ? "rgba(255,255,255,0.22)"
                            : "rgba(15,23,42,0.2)",
                        backgroundColor: settings.surfaceColor,
                      }}
                    >
                      Estúdio White-Label
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Planos Interativos */}
      <PricingSection plans={plans} />
    </div>
  );
}
