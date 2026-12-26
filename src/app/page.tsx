import Link from "next/link";
import { eq } from "drizzle-orm";
import {
  Scissors,
  ShieldCheck,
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
  MapPin,
} from "lucide-react";
import { withSuperAdminContext } from "@/lib/db/tenant-context";
import { tenants, tenantSettings, saasPlans } from "@/lib/db/schema";
import { PricingSection } from "@/components/marketing/pricing-section";
import { InteractiveShowcase } from "@/components/marketing/interactive-showcase";
import { getAccessibleForeground } from "@/lib/theme/colors";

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
    <div className="min-h-screen bg-[#FAF9F6] text-stone-950">
      {/* Header Editorial Clean */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF9F6]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-950 text-amber-400">
              <Scissors className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              barber<span className="text-amber-600">GESTOR</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-medium text-stone-600 md:flex">
            <a href="#dores" className="transition hover:text-stone-950">
              Na prática
            </a>
            <a href="#alavancas" className="transition hover:text-stone-950">
              Alavancas de receita
            </a>
            <a href="#demos" className="transition hover:text-stone-950">
              Vitrines ao vivo
            </a>
            <a href="#precos" className="transition hover:text-stone-950">
              Planos
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="hidden h-10 items-center rounded-xl px-3.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-200/60 sm:inline-flex"
            >
              Entrar
            </Link>
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-xl bg-stone-950 px-4 text-xs font-semibold text-white transition hover:bg-stone-800"
            >
              Testar 7 dias grátis
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">
            Plataforma de Agendamento e Gestão para Barbearias
          </p>

          <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight text-stone-950 sm:text-5xl lg:text-6xl">
            Agenda cheia, caixa transparente e vitrine exclusiva com a sua marca.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
            Seus clientes agendam em segundos pelo link na bio sem baixar
            aplicativo. Você controla cada cadeira, comissões, clube de
            assinatura e fidelidade em um único painel.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#demos"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-stone-950 px-6 text-sm font-semibold text-white shadow-soft-md transition hover:bg-stone-800"
            >
              Explorar barbearias ao vivo
              <ArrowRight className="h-4 w-4 text-amber-400" />
            </a>
            <Link
              href="/login"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-stone-300 bg-white px-6 text-sm font-semibold text-stone-900 transition hover:bg-stone-100"
            >
              Acessar painel da plataforma
            </Link>
          </div>

          <p className="mt-4 text-xs text-stone-500">
            7 dias grátis, sem cartão · Zero taxa sobre pagamentos na maquininha
            ou dinheiro no balcão
          </p>
        </div>

        {/* Showcase Interativo Real */}
        <InteractiveShowcase />
      </section>

      {/* As 4 Dores Reais */}
      <section id="dores" className="border-y border-stone-200/80 bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
              Na prática do salão
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Quatro ralos de faturamento fechados desde a primeira semana.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: CalendarX2,
                title: "Cliente que marca e falta",
                pain: "Cadeira vazia no horário nobre sem aviso prévio.",
                fix: "Desconto no Pix antecipado e política antifalta transparente na reserva.",
              },
              {
                icon: MessageSquareWarning,
                title: "Agenda perdida no WhatsApp",
                pain: "Mensagens acumuladas entre cortes e conflitos de horário.",
                fix: "Link exclusivo 24h na bio do Instagram com disponibilidade em tempo real.",
              },
              {
                icon: TrendingDown,
                title: "Movimento imprevisível",
                pain: "Semana cheia, semana parada, sem receita garantida.",
                fix: "Clube de Assinatura próprio da unidade com cobrança mensal recorrente.",
              },
              {
                icon: Coins,
                title: "Fechamento de comissão demorado",
                pain: "Planilhas no fim do mês e dúvidas no repasse da equipe.",
                fix: "Extrato automático por barbeiro calculado a cada comanda concluída.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200/80 bg-[#FAF9F6] p-6"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-950 text-amber-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-stone-950">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-500">
                      {item.pain}
                    </p>
                  </div>
                  <p className="mt-4 border-t border-stone-200/80 pt-3.5 text-xs font-medium leading-relaxed text-stone-900">
                    {item.fix}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6 Alavancas de Receita */}
      <section id="alavancas" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
            Alavancas de receita
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Recursos feitos para elevar o ticket médio em cada cadeira.
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "Proteção Antifalta Inteligente",
              sim: "Serviço R$ 75,00 → Retém R$ 22,50 e devolve R$ 52,50 em crédito",
              desc: "Se o cliente pré-pago faltar sem avisar, sua cadeira fica protegida e o crédito traz o cliente de volta.",
            },
            {
              icon: Zap,
              title: "Desconto Inteligente no Pix Online",
              sim: "-5% online: R$ 75,00 → R$ 71,25 garantido antes do atendimento",
              desc: "Incentivo configurável para antecipar o recebimento e reduzir drasticamente faltas.",
            },
            {
              icon: ShoppingBag,
              title: "Upsell de Produtos no Checkout",
              sim: "Corte + Barba → + Pomada Matte R$ 55,00 em 1 toque",
              desc: "Sugestão visual de pomadas e óleos no passo final para retirar no balcão.",
            },
            {
              icon: Crown,
              title: "Horário VIP (Precificação de Pico)",
              sim: "Sexta 18:30 VIP (+20%): R$ 90,00 vs Terça 14:30: R$ 75,00",
              desc: "Rentabilize os horários mais disputados da semana com acréscimo transparente.",
            },
            {
              icon: Award,
              title: "Cartão Fidelidade Digital",
              sim: "9 selos concluídos + 10º corte cortesia automático",
              desc: "Experiência estilo carteira digital no celular do cliente para aumentar retorno.",
            },
            {
              icon: BellRing,
              title: "Reativação de Clientes Ausentes",
              sim: "Alerta automático após 30 dias sem visita + link WhatsApp",
              desc: "Identifique clientes sumidos no painel e dispare o convite de retorno em 1 clique.",
            },
          ].map((lever) => {
            const Icon = lever.icon;
            return (
              <div
                key={lever.title}
                className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-soft-sm transition hover:-translate-y-0.5 hover:shadow-soft-md"
              >
                <Icon className="h-5 w-5 text-amber-600" />
                <h3 className="mt-3.5 text-base font-semibold text-stone-950">
                  {lever.title}
                </h3>
                <div className="mt-2.5 rounded-xl bg-[#F7F6F2] px-3 py-2 text-[11px] font-semibold tabular-nums text-stone-800">
                  {lever.sim}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-stone-600">
                  {lever.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Vitrines Demo Ao Vivo */}
      <section id="demos" className="border-y border-stone-200/80 bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
              Vitrines White-Label ao vivo
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Mesma plataforma, duas barbearias com identidades completamente
              distintas.
            </h2>
            <p className="mt-2.5 text-sm text-stone-600">
              Experimente agendar como cliente ou personalize cores, fotos e
              regras em tempo real no Estúdio da Marca.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {demoTenants.map(({ tenant, settings, plan }) => {
              const btnFg = getAccessibleForeground(settings.primaryColor);
              return (
                <div
                  key={tenant.id}
                  className="group overflow-hidden rounded-3xl border border-stone-200 shadow-soft-md transition hover:-translate-y-0.5 hover:shadow-soft-lg"
                  style={{
                    backgroundColor: settings.bgColor,
                    color: settings.textColor,
                  }}
                >
                  <div className="relative h-48 w-full overflow-hidden">
                    {settings.bannerUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={settings.bannerUrl}
                        alt={tenant.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    )}
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `linear-gradient(180deg, rgba(0,0,0,0.12) 0%, ${settings.bgColor} 100%)`,
                      }}
                    />
                    <span
                      className="absolute left-5 top-4 rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm"
                      style={{
                        backgroundColor: settings.primaryColor,
                        color: btnFg,
                      }}
                    >
                      Plano {plan.name}
                    </span>
                  </div>

                  <div className="px-6 pb-7 pt-2 sm:px-8">
                    <h3 className="text-2xl font-semibold tracking-tight">
                      {tenant.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed opacity-80">
                      {settings.slogan}
                    </p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs opacity-70">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{settings.address}</span>
                    </p>

                    <div className="mt-6 flex flex-wrap gap-2.5">
                      <Link
                        href={`/${tenant.slug}`}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-semibold shadow-sm transition hover:opacity-90"
                        style={{
                          backgroundColor: settings.primaryColor,
                          color: btnFg,
                        }}
                      >
                        Agendar como cliente
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/${tenant.slug}/admin/personalizacao`}
                        className="inline-flex h-10 items-center rounded-xl border px-4 text-xs font-semibold transition hover:opacity-80"
                        style={{
                          borderColor:
                            settings.themeMode === "dark"
                              ? "rgba(255,255,255,0.2)"
                              : "rgba(15,23,42,0.16)",
                          backgroundColor: settings.surfaceColor,
                        }}
                      >
                        Estúdio da Marca
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Planos */}
      <PricingSection plans={plans} />

      {/* Footer Comercial */}
      <footer className="border-t border-stone-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-10 text-xs text-stone-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-950 text-amber-400">
              <Scissors className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold text-stone-900">
              barber<span className="text-amber-600">GESTOR</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/barbearia-vintage" className="hover:text-stone-950">
              Demo Vintage
            </Link>
            <Link href="/corte-urbano" className="hover:text-stone-950">
              Demo Urbano
            </Link>
            <Link href="/login" className="hover:text-stone-950">
              Acessar conta
            </Link>
          </div>
          <p>© {new Date().getFullYear()} barberGESTOR. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
