import Link from "next/link";
import {
  LayoutDashboard,
  Palette,
  ExternalLink,
  Scissors,
  LogOut,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function AdminNav({
  slug,
  tenantName,
  planName,
  managerName,
  primaryColor,
  themeMode,
  activeTab,
}: {
  slug: string;
  tenantName: string;
  planName: string;
  managerName: string;
  primaryColor: string;
  themeMode: "dark" | "light";
  activeTab: "overview" | "personalizacao";
}) {
  return (
    <header className="border-b border-slate-200 bg-white font-sans text-slate-900">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl font-bold shadow-sm"
            style={{
              backgroundColor: primaryColor,
              color: themeMode === "dark" ? "#0C0B09" : "#FFFFFF",
            }}
          >
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900">
                Admin • {tenantName}
              </h1>
              <Badge variant="secondary">Plano {planName}</Badge>
            </div>
            <p className="text-xs text-slate-500">
              Gestor: {managerName} • /{slug}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${slug}/admin`}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              activeTab === "overview"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Visão Geral
          </Link>

          <Link
            href={`/${slug}/admin/personalizacao`}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              activeTab === "personalizacao"
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            Personalização White-Label
          </Link>

          <Link
            href={`/${slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Vitrine Pública
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <Link
            href={`/${slug}/barbeiro`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Scissors className="h-3.5 w-3.5" />
            Portal Barbeiro
          </Link>

          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
