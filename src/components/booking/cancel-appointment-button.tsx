"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

export function CancelAppointmentButton({
  appointmentId,
  slug,
  clientWhatsapp,
}: {
  appointmentId: string;
  slug: string;
  clientWhatsapp: string;
}) {
  const router = useRouter();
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
      router.refresh();
    } catch {
      setError("Erro de conexão.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        disabled={loading}
        onClick={handleCancel}
        className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1 text-[11px] font-bold text-red-400 hover:bg-red-500/20 disabled:opacity-50"
      >
        {loading ? "Cancelando..." : "Cancelar"}
      </button>
      {error && <span className="mt-1 text-[10px] text-red-400">{error}</span>}
    </div>
  );
}
