"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight } from "lucide-react";
import { formatWhatsAppBR } from "@/lib/formatters/br";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function WhatsAppLookupForm({
  slug,
  initialValue = "",
  compact = false,
}: {
  slug: string;
  initialValue?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [phone, setPhone] = React.useState(formatWhatsAppBR(initialValue));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) return;
    router.push(`/${slug}/minha-conta?whatsapp=${digits}`);
  }

  if (compact) {
    return (
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-2xl border border-wl-border bg-wl-surface p-2"
      >
        <Search className="ml-2.5 h-4 w-4 shrink-0 text-wl-muted" />
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(formatWhatsAppBR(e.target.value))}
          placeholder="Trocar conta por WhatsApp: (11) 99999-9999"
          className="h-9 flex-1 bg-transparent text-xs text-wl-text placeholder:text-wl-muted outline-none"
        />
        <Button type="submit" variant="tenant" size="sm">
          Consultar
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label
          htmlFor="lookup-whatsapp"
          className="mb-1.5 block text-xs font-medium text-wl-muted"
        >
          Número de WhatsApp com DDD
        </label>
        <Input
          id="lookup-whatsapp"
          tenant
          type="tel"
          required
          placeholder="(11) 99555-4444"
          value={phone}
          onChange={(e) => setPhone(formatWhatsAppBR(e.target.value))}
        />
      </div>
      <Button type="submit" variant="tenant" size="lg" className="w-full">
        Acessar meus agendamentos
        <ArrowRight className="h-4 w-4" />
      </Button>
    </form>
  );
}
