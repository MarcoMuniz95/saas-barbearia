import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  Award,
  Crown,
  Calendar,
  Scissors,
  Star,
  RotateCcw,
  Sparkles,
  Phone,
  Clock,
} from "lucide-react";
import { getTenantBySlug } from "@/lib/tenants/queries";
import { getServerSession } from "@/lib/auth/session";
import { withTenantContext } from "@/lib/db/tenant-context";
import {
  appointments,
  appointmentItems,
  barbers,
  loyaltyCards,
  clubSubscriptions,
  clubPlans,
  users,
} from "@/lib/db/schema";
import {
  formatCurrencyBRL,
  formatDateTimeBR,
  formatAppointmentStatusPT,
  formatWhatsAppBR,
} from "@/lib/formatters/br";
import { CancelAppointmentButton } from "@/components/booking/cancel-appointment-button";
import { WhatsAppLookupForm } from "@/components/client/whatsapp-lookup-form";

export const dynamic = "force-dynamic";

export default async function ClientAccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ whatsapp?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const whatsappSearch = (query.whatsapp || "").replace(/\D/g, "");

  const resolved = await getTenantBySlug(slug);
  if (!resolved || !resolved.settings) notFound();

  const { tenant, settings } = resolved;
  const session = await getServerSession();

  const clientData = await withTenantContext(tenant.id, async (tx) => {
    const allUsers = await tx.select().from(users);
    const hasExplicitLookup = whatsappSearch.length >= 10;
    const isAuthenticatedClientForTenant =
      session?.role === "CLIENT" && session.tenantId === tenant.id;

    const activeClient = hasExplicitLookup
      ? allUsers.find(
          (u) =>
            u.role === "CLIENT" &&
            u.whatsapp.replace(/\D/g, "") === whatsappSearch
        ) ?? null
      : isAuthenticatedClientForTenant
      ? allUsers.find((u) => u.id === session!.userId) ?? null
      : null;

    if (!activeClient) {
      return {
        client: null,
        notFoundByPhone: hasExplicitLookup,
        history: [],
        loyalty: null,
        subscription: null,
      };
    }

    const clientAppointments = await tx
      .select()
      .from(appointments)
      .where(eq(appointments.clientId, activeClient.id))
      .orderBy(desc(appointments.startAt));

    const allItems = await tx.select().from(appointmentItems);
    const allBarbers = await tx.select().from(barbers);
    const barberMap = new Map(allBarbers.map((b) => [b.id, b]));

    const enrichedHistory = clientAppointments.map((appt) => {
      const items = allItems.filter((i) => i.appointmentId === appt.id);
      const serviceItems = items.filter((i) => i.itemType === "SERVICE");
      const productItems = items.filter((i) => i.itemType === "PRODUCT");
      const barber = barberMap.get(appt.barberId);
      return {
        ...appt,
        barberName: barber?.name || "Profissional da unidade",
        barberAvatar: barber?.avatarUrl || "",
        serviceNames: serviceItems.map((i) => i.nameSnapshot),
        serviceRefIds: serviceItems
          .map((i) => i.referenceId)
          .filter((id): id is string => Boolean(id)),
        productNames: productItems.map((i) => i.nameSnapshot),
      };
    });

    const [loyalty] = await tx
      .select()
      .from(loyaltyCards)
      .where(eq(loyaltyCards.clientId, activeClient.id))
      .limit(1);

    const [sub] = await tx
      .select({
        subscription: clubSubscriptions,
        plan: clubPlans,
      })
      .from(clubSubscriptions)
      .innerJoin(clubPlans, eq(clubSubscriptions.clubPlanId, clubPlans.id))
      .where(eq(clubSubscriptions.clientId, activeClient.id))
      .limit(1);

    return {
      client: activeClient,
      notFoundByPhone: false,
      history: enrichedHistory,
      loyalty: loyalty ?? null,
      subscription: sub ?? null,
    };
  });

  const upcomingAppointments = clientData.history.filter(
    (a) => a.status === "CONFIRMED" && new Date(a.startAt).getTime() > Date.now()
  );
  const pastAppointments = clientData.history.filter(
    (a) =>
      !(a.status === "CONFIRMED" && new Date(a.startAt).getTime() > Date.now())
  );

  const loyaltyProgress = clientData.loyalty
    ? Math.min(
        100,
        Math.round(
          (clientData.loyalty.stampsEarned /
            Math.max(1, clientData.loyalty.stampsRequired)) *
            100
        )
      )
    : 0;

  return (
    <div className="min-h-screen pb-24">
      {/* Header Clean */}
      <header className="sticky top-0 z-30 border-b border-wl-border bg-wl-bg/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            href={`/${tenant.slug}`}
            className="inline-flex items-center gap-2 text-xs font-medium text-wl-muted transition hover:text-wl-text"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar para {tenant.name}</span>
          </Link>
          <Link
            href={`/${tenant.slug}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-wl-primary px-3.5 text-xs font-semibold text-wl-primary-fg transition hover:bg-wl-primary-hover"
          >
            Novo agendamento
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
        {/* ESTADO SEM IDENTIFICAÇÃO — PRIVACIDADE PRESERVADA */}
        {!clientData.client ? (
          <div className="animate-fade-up mx-auto max-w-md rounded-3xl border border-wl-border bg-wl-surface p-6 sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-wl-primary-soft text-wl-primary">
              <Phone className="h-5 w-5" />
            </div>
            <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
              Acesse sua conta na {tenant.name}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-wl-muted">
              Informe o mesmo WhatsApp usado no seu agendamento para consultar
              seus horários, selos de fidelidade e status do clube — sem precisar
              de senha.
            </p>

            {clientData.notFoundByPhone && (
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-400">
                Não encontramos reservas para{" "}
                <strong>{formatWhatsAppBR(whatsappSearch)}</strong> nesta unidade.
              </div>
            )}

            <div className="mt-6">
              <WhatsAppLookupForm
                slug={tenant.slug}
                initialValue={whatsappSearch}
              />
            </div>

            <div className="mt-6 border-t border-wl-border pt-4 text-center text-xs text-wl-muted">
              Ainda não agendou conosco?{" "}
              <Link
                href={`/${tenant.slug}`}
                className="font-semibold text-wl-primary hover:underline"
              >
                Escolher horário agora
              </Link>
            </div>
          </div>
        ) : (
          <div className="animate-fade-up space-y-6">
            {/* Cabeçalho do Cliente + Troca rápida */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-wl-primary">
                  Área do Cliente · {tenant.name}
                </p>
                <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight">
                  Olá, {clientData.client.name.split(" ")[0]}
                </h1>
                <p className="mt-1 text-xs text-wl-muted">
                  {formatWhatsAppBR(clientData.client.whatsapp)} ·{" "}
                  {clientData.history.length} atendimento(s) registrado(s)
                </p>
              </div>
              <div className="w-full sm:max-w-xs">
                <WhatsAppLookupForm
                  slug={tenant.slug}
                  initialValue={whatsappSearch}
                  compact
                />
              </div>
            </div>

            {/* GRID SUPERIOR: CARTÃO FIDELIDADE WALLET + CLUBE DE ASSINATURA */}
            <div className="grid gap-5 md:grid-cols-12">
              {settings.showLoyaltyCard && clientData.loyalty && (
                <div className="relative overflow-hidden rounded-3xl border border-wl-primary-border bg-gradient-to-br from-wl-surface via-wl-elevated to-wl-bg p-6 shadow-soft-md md:col-span-7">
                  <div
                    className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-20 blur-3xl"
                    style={{ backgroundColor: "var(--wl-primary)" }}
                  />
                  <div className="relative flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-wl-primary">
                        <Award className="h-3.5 w-3.5" />
                        Cartão Fidelidade Digital
                      </span>
                      <p className="mt-1 font-heading text-lg font-semibold">
                        {tenant.name}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold tabular-nums text-wl-primary">
                        {clientData.loyalty.stampsEarned}
                        <span className="text-xs font-normal text-wl-muted">
                          /{clientData.loyalty.stampsRequired}
                        </span>
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-wl-muted">
                        Selos
                      </p>
                    </div>
                  </div>

                  {/* Barra de progresso */}
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-wl-border">
                    <div
                      className="h-full rounded-full bg-wl-primary transition-all duration-500"
                      style={{ width: `${loyaltyProgress}%` }}
                    />
                  </div>

                  {/* Grade de 10 selos estilizados */}
                  <div className="mt-4 grid grid-cols-5 gap-2">
                    {Array.from({
                      length: clientData.loyalty.stampsRequired,
                    }).map((_, idx) => {
                      const isRewardSlot =
                        idx === clientData.loyalty!.stampsRequired - 1;
                      const filled =
                        idx < (clientData.loyalty?.stampsEarned ?? 0);
                      return (
                        <div
                          key={idx}
                          className={`flex h-10 items-center justify-center rounded-xl border text-xs font-semibold transition ${
                            filled
                              ? "border-wl-primary bg-wl-primary text-wl-primary-fg shadow-sm"
                              : isRewardSlot
                              ? "border-dashed border-wl-primary-border bg-wl-primary-soft text-wl-primary"
                              : "border-wl-border bg-wl-bg/60 text-wl-muted"
                          }`}
                        >
                          {isRewardSlot ? (
                            <Star className="h-4 w-4" />
                          ) : filled ? (
                            <Scissors className="h-3.5 w-3.5" />
                          ) : (
                            <span className="tabular-nums opacity-60">
                              {idx + 1}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex items-center justify-between text-[11px] text-wl-muted">
                    <span>
                      Faltam{" "}
                      <strong className="text-wl-text">
                        {Math.max(
                          0,
                          clientData.loyalty.stampsRequired -
                            clientData.loyalty.stampsEarned
                        )}{" "}
                        visita(s)
                      </strong>{" "}
                      para 1 corte cortesia
                    </span>
                    {clientData.loyalty.rewardsClaimed > 0 && (
                      <span className="inline-flex items-center gap-1 font-medium text-wl-primary">
                        <Sparkles className="h-3 w-3" />
                        {clientData.loyalty.rewardsClaimed} resgatado(s)
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Status do Clube */}
              <div
                className={`flex flex-col justify-between rounded-3xl border border-wl-border bg-wl-surface p-6 ${
                  settings.showLoyaltyCard && clientData.loyalty
                    ? "md:col-span-5"
                    : "md:col-span-12"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-wl-primary">
                      <Crown className="h-3.5 w-3.5" />
                      Clube de Assinatura
                    </span>
                    {clientData.subscription && (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-500">
                        Ativo
                      </span>
                    )}
                  </div>

                  {clientData.subscription ? (
                    <div className="mt-4">
                      <h2 className="font-heading text-lg font-semibold">
                        {clientData.subscription.plan.name}
                      </h2>
                      <p className="mt-1 text-xs text-wl-muted">
                        {formatCurrencyBRL(
                          clientData.subscription.plan.priceCents
                        )}
                        /mês
                      </p>
                      <div className="mt-4 rounded-xl border border-wl-border bg-wl-bg p-3 text-xs">
                        <p className="text-wl-muted">Cortes usados no ciclo</p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums">
                          {clientData.subscription.subscription.cutsUsedMonth}
                          {clientData.subscription.plan.monthlyLimit
                            ? ` / ${clientData.subscription.plan.monthlyLimit}`
                            : " · Ilimitado"}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4">
                      <h2 className="font-heading text-base font-semibold">
                        Economize mantendo o corte em dia
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-wl-muted">
                        Você ainda não possui assinatura ativa. Conheça os
                        planos mensais na vitrine da barbearia.
                      </p>
                    </div>
                  )}
                </div>

                <Link
                  href={`/${tenant.slug}`}
                  className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl border border-wl-border bg-wl-bg text-xs font-semibold transition hover:border-wl-border-strong"
                >
                  {clientData.subscription
                    ? "Agendar corte do clube"
                    : "Ver planos disponíveis"}
                </Link>
              </div>
            </div>

            {/* PRÓXIMOS AGENDAMENTOS */}
            {upcomingAppointments.length > 0 && (
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
                    <Calendar className="h-4 w-4 text-wl-primary" />
                    Próximos agendamentos ({upcomingAppointments.length})
                  </h2>
                  <span className="text-[11px] text-wl-muted">
                    Cancelamento grátis até {settings.cancelPolicyHours}h antes
                  </span>
                </div>

                <div className="space-y-3">
                  {upcomingAppointments.map((appt) => {
                    const serviceTitle =
                      appt.serviceNames.length > 0
                        ? appt.serviceNames.join(" + ")
                        : "Atendimento agendado";
                    return (
                      <div
                        key={appt.id}
                        className="rounded-2xl border border-wl-primary-border bg-wl-surface p-4 sm:p-5"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-3.5">
                            {appt.barberAvatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={appt.barberAvatar}
                                alt={appt.barberName}
                                className="h-12 w-12 shrink-0 rounded-xl object-cover object-top"
                              />
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-wl-primary-soft font-heading text-sm font-semibold text-wl-primary">
                                {appt.barberName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold">
                                  {serviceTitle}
                                </span>
                                {appt.isVipSlot && (
                                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                                    ★ VIP
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-wl-muted">
                                <span className="inline-flex items-center gap-1 font-medium tabular-nums text-wl-text">
                                  <Clock className="h-3.5 w-3.5 text-wl-primary" />
                                  {formatDateTimeBR(appt.startAt)}
                                </span>
                                <span>·</span>
                                <span>com {appt.barberName}</span>
                              </p>
                              {appt.productNames.length > 0 && (
                                <p className="mt-1 text-[11px] text-wl-muted">
                                  Produtos: {appt.productNames.join(", ")}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                            <span className="text-base font-bold tabular-nums text-wl-primary">
                              {formatCurrencyBRL(appt.totalPriceCents)}
                            </span>
                            <CancelAppointmentButton
                              appointmentId={appt.id}
                              slug={tenant.slug}
                              clientWhatsapp={appt.clientWhatsapp}
                              serviceSummary={serviceTitle}
                              dateLabel={formatDateTimeBR(appt.startAt)}
                              cancelPolicyHours={settings.cancelPolicyHours}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* HISTÓRICO COM REAGENDAMENTO EM 1 TOQUE */}
            <section>
              <h2 className="mb-3 font-heading text-lg font-semibold">
                Histórico de atendimentos
              </h2>

              {pastAppointments.length === 0 ? (
                <div className="rounded-2xl border border-wl-border bg-wl-surface p-8 text-center text-xs text-wl-muted">
                  Seus atendimentos concluídos aparecerão aqui com opção de
                  agendar novamente em um toque.
                </div>
              ) : (
                <div className="space-y-3">
                  {pastAppointments.map((appt) => {
                    const serviceTitle =
                      appt.serviceNames.length > 0
                        ? appt.serviceNames.join(" + ")
                        : "Atendimento";
                    const rebookHref = `/${tenant.slug}?barber=${
                      appt.barberId
                    }${
                      appt.serviceRefIds.length > 0
                        ? `&services=${appt.serviceRefIds.join(",")}`
                        : ""
                    }`;

                    return (
                      <div
                        key={appt.id}
                        className="flex flex-col gap-3 rounded-2xl border border-wl-border bg-wl-surface p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3.5">
                          {appt.barberAvatar ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={appt.barberAvatar}
                              alt={appt.barberName}
                              className="h-11 w-11 shrink-0 rounded-xl object-cover object-top"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-wl-subtle text-xs font-semibold text-wl-muted">
                              {appt.barberName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-semibold">
                              {serviceTitle}
                            </p>
                            <p className="mt-0.5 text-xs text-wl-muted">
                              <span className="tabular-nums">
                                {formatDateTimeBR(appt.startAt)}
                              </span>{" "}
                              · {appt.barberName} ·{" "}
                              <span
                                className={
                                  appt.status === "COMPLETED"
                                    ? "text-emerald-500"
                                    : appt.status === "CANCELED" ||
                                      appt.status === "NO_SHOW"
                                    ? "text-red-400"
                                    : "text-wl-text"
                                }
                              >
                                {formatAppointmentStatusPT(appt.status)}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <span className="text-sm font-semibold tabular-nums">
                            {formatCurrencyBRL(appt.totalPriceCents)}
                          </span>
                          <Link
                            href={rebookHref}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-wl-border bg-wl-bg px-3 text-xs font-semibold transition hover:border-wl-primary hover:text-wl-primary"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Agendar novamente
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
