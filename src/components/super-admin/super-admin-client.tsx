"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  ExternalLink,
  Power,
  ShieldCheck,
  PauseCircle,
} from "lucide-react";
import {
  formatCurrencyBRL,
  formatCpfCnpj,
  formatDateBR,
} from "@/lib/formatters/br";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

interface SuperAdminTenantRow {
  id: string;
  name: string;
  slug: string;
  documentCpfCnpj: string;
  status: "ACTIVE" | "TRIAL" | "SUSPENDED";
  createdAt: string;
  planName: string;
  planPriceCents: number;
  primaryColor: string;
  themeMode: "dark" | "light";
}

export function SuperAdminClient({
  tenants,
}: {
  tenants: SuperAdminTenantRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "ACTIVE" | "SUSPENDED"
  >("ALL");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.documentCpfCnpj.includes(q);
      const matchesStatus =
        statusFilter === "ALL" ? true : t.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [tenants, search, statusFilter]);

  async function toggleStatus(tenant: SuperAdminTenantRow) {
    const nextStatus = tenant.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    setBusyId(tenant.id);
    try {
      const res = await fetch(`/api/admin/tenants/${tenant.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        toast({
          title: "Erro ao alterar status",
          type: "error",
        });
        setBusyId(null);
        return;
      }
      toast({
        title:
          nextStatus === "ACTIVE"
            ? `${tenant.name} reativada`
            : `${tenant.name} suspensa`,
        description:
          nextStatus === "ACTIVE"
            ? "A vitrine pública já está disponível para agendamentos."
            : "Agendamentos temporariamente pausados.",
      });
      setBusyId(null);
      router.refresh();
    } catch {
      toast({ title: "Falha de conexão", type: "error" });
      setBusyId(null);
    }
  }

  return (
    <Card className="mt-6">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Barbearias na Plataforma ({filtered.length})</CardTitle>
          <p className="mt-0.5 text-xs text-stone-500">
            Gerencie planos, acessos administrativos e disponibilidade de cada
            unidade.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar barbearia ou slug..."
              className="h-10 pl-9 text-xs"
            />
          </div>
          <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1">
            {[
              { id: "ALL" as const, label: "Todas" },
              { id: "ACTIVE" as const, label: "Ativas" },
              { id: "SUSPENDED" as const, label: "Suspensas" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  statusFilter === opt.id
                    ? "bg-white text-stone-950 shadow-sm"
                    : "text-stone-500 hover:text-stone-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                <th className="pb-3 pr-4">Unidade</th>
                <th className="pb-3 pr-4">CNPJ</th>
                <th className="pb-3 pr-4">Plano</th>
                <th className="pb-3 pr-4">Tema</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Desde</th>
                <th className="pb-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.map((t) => (
                <tr key={t.id} className="transition hover:bg-stone-50/70">
                  <td className="py-4 pr-4">
                    <p className="font-semibold text-stone-950">{t.name}</p>
                    <p className="text-xs text-stone-500">/{t.slug}</p>
                  </td>
                  <td className="py-4 pr-4 text-xs tabular-nums text-stone-600">
                    {formatCpfCnpj(t.documentCpfCnpj)}
                  </td>
                  <td className="py-4 pr-4">
                    <Badge variant="secondary">
                      {t.planName} · {formatCurrencyBRL(t.planPriceCents)}
                    </Badge>
                  </td>
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-2 text-xs text-stone-600">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-stone-300"
                        style={{ backgroundColor: t.primaryColor }}
                      />
                      <span className="capitalize">
                        {t.themeMode === "dark" ? "Escuro" : "Claro"}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 pr-4">
                    <Badge
                      variant={t.status === "ACTIVE" ? "success" : "destructive"}
                    >
                      {t.status === "ACTIVE" ? (
                        <>
                          <ShieldCheck className="h-3 w-3" />
                          Ativa
                        </>
                      ) : (
                        <>
                          <PauseCircle className="h-3 w-3" />
                          Suspensa
                        </>
                      )}
                    </Badge>
                  </td>
                  <td className="py-4 pr-4 text-xs tabular-nums text-stone-500">
                    {formatDateBR(t.createdAt)}
                  </td>
                  <td className="py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        href={`/${t.slug}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
                      >
                        Vitrine
                        <ExternalLink className="h-3 w-3 text-stone-400" />
                      </Link>
                      <Link
                        href={`/${t.slug}/admin`}
                        className="inline-flex h-8 items-center rounded-lg bg-stone-950 px-2.5 text-xs font-semibold text-white transition hover:bg-stone-800"
                      >
                        Painel
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() => toggleStatus(t)}
                        title={
                          t.status === "ACTIVE"
                            ? "Suspender unidade"
                            : "Reativar unidade"
                        }
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition disabled:opacity-40 ${
                          t.status === "ACTIVE"
                            ? "border-stone-200 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
