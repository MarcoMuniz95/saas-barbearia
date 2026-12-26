"use client";

import * as React from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Palette,
  ExternalLink,
  Scissors,
  LogOut,
  Menu,
  X,
  Store,
  ShoppingBag,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getAccessibleForeground } from "@/lib/theme/colors";

export function AdminShell({
  slug,
  tenantName,
  planName,
  managerName,
  primaryColor,
  activeTab,
  children,
}: {
  slug: string;
  tenantName: string;
  planName: string;
  managerName: string;
  primaryColor: string;
  themeMode?: "dark" | "light";
  activeTab: "overview" | "catalogo" | "personalizacao";
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const iconFg = getAccessibleForeground(primaryColor);

  const navItems = [
    {
      href: `/${slug}/admin`,
      label: "Agenda & Operação",
      icon: LayoutDashboard,
      active: activeTab === "overview",
    },
    {
      href: `/${slug}/admin?tab=catalogo`,
      label: "Serviços & Produtos",
      icon: ShoppingBag,
      active: activeTab === "catalogo",
    },
    {
      href: `/${slug}/admin/personalizacao`,
      label: "Estúdio da Marca",
      icon: Palette,
      active: activeTab === "personalizacao",
    },
  ];

  const externalItems = [
    {
      href: `/${slug}`,
      label: "Ver Vitrine Pública",
      icon: Store,
    },
    {
      href: `/${slug}/barbeiro`,
      label: "Portal do Barbeiro",
      icon: Scissors,
    },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center gap-3 border-b border-stone-200/80 px-5 py-4">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold shadow-sm"
            style={{ backgroundColor: primaryColor, color: iconFg }}
          >
            {tenantName.slice(0, 1)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-stone-950">
              {tenantName}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <Badge variant="secondary" className="px-2 py-0 text-[10px]">
                {planName}
              </Badge>
              <span className="truncate text-[11px] text-stone-400">
                /{slug}
              </span>
            </div>
          </div>
        </div>

        <nav className="space-y-1 px-3 py-4">
          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
            Gestão da Unidade
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  item.active
                    ? "bg-stone-950 text-white shadow-sm"
                    : "text-stone-600 hover:bg-stone-100 hover:text-stone-950"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <p className="px-2.5 pb-1 pt-5 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
            Atalhos
          </p>
          {externalItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-950"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-stone-400" />
                  {item.label}
                </span>
                <ExternalLink className="h-3.5 w-3.5 text-stone-400" />
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-stone-200/80 p-4">
        <div className="mb-3 flex items-center gap-2.5 px-1">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-white">
            {managerName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-stone-900">
              {managerName}
            </p>
            <p className="text-[11px] text-stone-500">Gestor da barbearia</p>
          </div>
        </div>
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 text-xs font-semibold text-stone-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair da conta
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F6F2] font-sans text-stone-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-stone-200/80 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Topbar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200/80 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold"
            style={{ backgroundColor: primaryColor, color: iconFg }}
          >
            {tenantName.slice(0, 1)}
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight text-stone-950">
              {tenantName}
            </p>
            <p className="text-[11px] text-stone-500">Painel do Gestor</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menu"
          className="rounded-xl border border-stone-200 p-2 text-stone-700"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative h-full w-72 bg-white shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Fechar menu"
              className="absolute right-3 top-3.5 rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
