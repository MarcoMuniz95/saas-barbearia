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
  Search,
} from "lucide-react";
import { getTenantBySlug } from "@/lib/tenants/queries";
import { getServerSession } from "@/lib/auth/session";
import { withTenantContext } from "@/lib/db/tenant-context";
import {
  appointments,
  loyaltyCards,
  clubSubscriptions,
  clubPlans,
  users,
} from "@/lib/db/schema";
import {
  formatCurrencyBRL,
  formatDateTimeBR,
  formatAppointmentStatusPT,
} from "@/lib/formatters/br";
import { CancelAppointmentButton } from "@/components/booking/cancel-appointment-button";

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
    const activeClient =
      (whatsappSearch
        ? allUsers.find(
            (u) =>
              u.role === "CLIENT" &&
              u.whatsapp.replace(/\D/g, "") === whatsappSearch
          )
        : null) ||
      (session && session.tenantId === tenant.id
        ? allUsers.find((u) => u.id === session.userId)
        : null) ||
      allUsers.find((u) => u.role === "CLIENT");

    if (!activeClient) {
      return { client: null, history: [], loyalty: null, subscription: null };
    }

    const clientAppointments = await tx
      .select()
      .from(appointments)
      .where(eq(appointments.clientId, activeClient.id))
      .orderBy(desc(appointments.startAt));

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
      history: clientAppointments,
      loyalty: loyalty ?? null,
      subscription: sub ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-20">
      <Link
        href={`/${tenant.slug}`}
        className="inline-flex items-center gap-2 text-xs font-semibold text-wl-muted hover:opacity-80"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para Agendamento em {tenant.name}
      </Link>

      {/* Busca rápida por WhatsApp para clientes sem senha */}
      <form
        method="GET"
        className="mt-4 flex items-center gap-2 rounded-2xl border border-wl-border bg-wl-surface p-2.5"
      >
        <Search className="ml-2 h-4 w-4 text-wl-muted" />
        <input
          type="tel"
          name="whatsapp"
          defaultValue={whatsappSearch}
          placeholder="Consultar reservas por WhatsApp (ex: 11995554444)"
          className="flex-1 bg-transparent text-xs outline-none"
        />
        <button
          type="submit"
          className="rounded-xl px-3.5 py-1.5 text-xs font-bold"
          style={{
            backgroundColor: "var(--wl-primary)",
            color: "var(--wl-primary-fg)",
          }}
        >
          Buscar
        </button>
      </form>

      <div className="mt-4 rounded-3xl border border-wl-border bg-wl-surface p-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-wl-muted">
          Área do Cliente Final
        </span>
        <h1 className="mt-1 font-heading text-2xl font-bold">
          {clientData.client ? `Olá, ${clientData.client.name}` : "Minha Conta"}
        </h1>
        <p className="mt-1 text-xs text-wl-muted">
          Acompanhe seus horários, Clube de Assinatura e Cartão Fidelidade em{" "}
          <strong>{tenant.name}</strong>.
        </p>

        {/* Clube de Assinatura */}
        <div className="mt-6 rounded-2xl border border-wl-border bg-wl-bg p-4">
          <div className="flex items-center gap-2">
            <Crown className="h-4 w-4" style={{ color: "var(--wl-primary)" }} />
            <h2 className="font-heading text-sm font-bold">
              Status no Clube de Assinatura
            </h2>
          </div>
          {clientData.subscription ? (
            <div className="mt-2 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold">
                  {clientData.subscription.plan.name}
                </p>
                <p className="text-xs text-wl-muted">
                  Cortes utilizados neste mês:{" "}
                  {clientData.subscription.subscription.cutsUsedMonth}
                </p>
              </div>
              <span
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: "var(--wl-primary)",
                  color: "var(--wl-primary-fg)",
                }}
              >
                Ativo
              </span>
            </div>
          ) : (
            <p className="mt-2 text-xs text-wl-muted">
              Você ainda não possui assinatura recorrente ativa nesta unidade.
            </p>
          )}
        </div>

        {/* Cartão Fidelidade Gamificado (9 Selos + 10ª Estrela Prêmio) */}
        {settings.showLoyaltyCard && clientData.loyalty && (
          <div className="mt-4 rounded-2xl border border-wl-border bg-wl-bg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award
                  className="h-4 w-4"
                  style={{ color: "var(--wl-primary)" }}
                />
                <h2 className="font-heading text-sm font-bold">
                  Cartão Fidelidade Digital
                </h2>
              </div>
              <span className="text-xs font-bold">
                {clientData.loyalty.stampsEarned} /{" "}
                {clientData.loyalty.stampsRequired} selos
              </span>
            </div>

            <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
              {Array.from({ length: clientData.loyalty.stampsRequired }).map(
                (_, idx) => {
                  const isRewardSlot =
                    idx === clientData.loyalty!.stampsRequired - 1;
                  const filled = idx < (clientData.loyalty?.stampsEarned ?? 0);
                  return (
                    <div
                      key={idx}
                      className="flex h-10 items-center justify-center rounded-xl border border-wl-border text-xs font-bold"
                      style={
                        filled
                          ? {
                              backgroundColor: "var(--wl-primary)",
                              color: "var(--wl-primary-fg)",
                            }
                          : undefined
                      }
                    >
                      {isRewardSlot ? (
                        <Star className="h-4 w-4" />
                      ) : filled ? (
                        <Scissors className="h-3.5 w-3.5" />
                      ) : (
                        idx + 1
                      )}
                    </div>
                  );
                }
              )}
            </div>
            <p className="mt-2 text-[11px] text-wl-muted">
              Faltam{" "}
              {Math.max(
                0,
                clientData.loyalty.stampsRequired -
                  clientData.loyalty.stampsEarned
              )}{" "}
              visita(s) para desbloquear sua estrela de corte cortesia!
            </p>
          </div>
        )}

        {/* Histórico e Próximos Agendamentos */}
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar
                className="h-4 w-4"
                style={{ color: "var(--wl-primary)" }}
              />
              <h2 className="font-heading text-sm font-bold">
                Meus Agendamentos ({clientData.history.length})
              </h2>
            </div>
            <span className="text-[11px] text-wl-muted">
              Cancelamento até {settings.cancelPolicyHours}h antes
            </span>
          </div>

          <div className="space-y-2.5">
            {clientData.history.map((appt) => {
              const isFutureConfirmed =
                appt.status === "CONFIRMED" &&
                new Date(appt.startAt).getTime() > Date.now();

              return (
                <div
                  key={appt.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-wl-border bg-wl-bg p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold">
                        {formatDateTimeBR(appt.startAt)}
                      </p>
                      {appt.isVipSlot && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                          ★ VIP
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-wl-muted">
                      Status:{" "}
                      <strong>{formatAppointmentStatusPT(appt.status)}</strong>{" "}
                      • {formatCurrencyBRL(appt.totalPriceCents)}
                    </p>
                  </div>

                  {isFutureConfirmed ? (
                    <CancelAppointmentButton
                      appointmentId={appt.id}
                      slug={tenant.slug}
                      clientWhatsapp={appt.clientWhatsapp}
                    />
                  ) : (
                    <span
                      className="font-extrabold"
                      style={{ color: "var(--wl-primary)" }}
                    >
                      {formatCurrencyBRL(appt.totalPriceCents)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
