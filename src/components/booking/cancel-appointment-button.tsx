"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

export function CancelAppointmentButton({
  appointmentId,
  slug,
  clientWhatsapp,
  serviceSummary,
  dateLabel,
  cancelPolicyHours,
}: {
  appointmentId: string;
  slug: string;
  clientWhatsapp: string;
  serviceSummary?: string;
  dateLabel?: string;
  cancelPolicyHours?: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleCancel() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${appointmentId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, clientWhatsapp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível cancelar.");
        setLoading(false);
        return;
      }
      setConfirmOpen(false);
      toast({
        title: "Agendamento cancelado",
        description: "Seu horário foi liberado com sucesso.",
        type: "info",
      });
      router.refresh();
    } catch {
      setError("Erro de conexão ao tentar cancelar.");
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setConfirmOpen(true);
        }}
        className="inline-flex h-8 items-center rounded-lg border border-red-500/35 bg-red-500/10 px-3 text-xs font-medium text-red-400 transition hover:bg-red-500/20"
      >
        Cancelar
      </button>

      <Modal
        open={confirmOpen}
        onClose={() => !loading && setConfirmOpen(false)}
        title="Cancelar agendamento?"
        description="Esta ação libera o horário na agenda do profissional."
        tenant
      >
        <div className="space-y-4">
          {(serviceSummary || dateLabel) && (
            <div className="rounded-xl border border-wl-border bg-wl-bg p-3.5 text-xs">
              {serviceSummary && <p className="font-semibold">{serviceSummary}</p>}
              {dateLabel && (
                <p className="mt-1 tabular-nums text-wl-muted">{dateLabel}</p>
              )}
            </div>
          )}

          {typeof cancelPolicyHours === "number" && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Cancelamento sem custo permitido até {cancelPolicyHours}h antes
                do horário marcado.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs font-medium text-red-400">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="tenantOutline"
              size="sm"
              disabled={loading}
              onClick={() => setConfirmOpen(false)}
            >
              Manter horário
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={loading}
              onClick={handleCancel}
            >
              {loading ? "Cancelando..." : "Confirmar cancelamento"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
