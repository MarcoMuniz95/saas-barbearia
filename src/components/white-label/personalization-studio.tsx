"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Palette,
  Store,
  Sliders,
  LayoutGrid,
  Smartphone,
  Monitor,
  Save,
  Check,
  Upload,
  Sparkles,
  MapPin,
  Instagram,
  Crown,
  ShoppingBag,
  Award,
  MessageCircle,
  ExternalLink,
} from "lucide-react";
import type { FontPreset, WeeklySchedule } from "@/lib/db/schema";
import { computeThemeCssVars } from "@/components/white-label/tenant-theme-provider";
import { formatCurrencyBRL, formatWhatsAppBR } from "@/lib/formatters/br";

const COLOR_PRESETS = [
  {
    name: "Ouro Vintage 1920",
    themeMode: "dark" as const,
    primaryColor: "#D4AF37",
    secondaryColor: "#B45309",
    bgColor: "#0C0B09",
    surfaceColor: "#171512",
    textColor: "#FAFAF9",
    fontPreset: "vintage" as FontPreset,
  },
  {
    name: "Azul Urbano Clean",
    themeMode: "light" as const,
    primaryColor: "#2563EB",
    secondaryColor: "#0F172A",
    bgColor: "#F8FAFC",
    surfaceColor: "#FFFFFF",
    textColor: "#0F172A",
    fontPreset: "modern" as FontPreset,
  },
  {
    name: "Esmeralda Club",
    themeMode: "dark" as const,
    primaryColor: "#10B981",
    secondaryColor: "#047857",
    bgColor: "#090D0B",
    surfaceColor: "#111915",
    textColor: "#F0FDF4",
    fontPreset: "modern" as FontPreset,
  },
  {
    name: "Editorial Minimal",
    themeMode: "light" as const,
    primaryColor: "#111111",
    secondaryColor: "#F5C531",
    bgColor: "#FAF9F5",
    surfaceColor: "#FFFFFF",
    textColor: "#111111",
    fontPreset: "minimal" as FontPreset,
  },
];

const WEEKDAYS_PT: Array<{ key: string; label: string }> = [
  { key: "monday", label: "Segunda-feira" },
  { key: "tuesday", label: "Terça-feira" },
  { key: "wednesday", label: "Quarta-feira" },
  { key: "thursday", label: "Quinta-feira" },
  { key: "friday", label: "Sexta-feira" },
  { key: "saturday", label: "Sábado" },
  { key: "sunday", label: "Domingo" },
];

export interface PersonalizationInitialState {
  tenantName: string;
  logoUrl: string;
  faviconUrl: string;
  bannerUrl: string;
  themeMode: "dark" | "light";
  primaryColor: string;
  secondaryColor: string;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  fontPreset: FontPreset;
  slogan: string;
  address: string;
  googleMapsUrl: string;
  whatsapp: string;
  instagram: string;
  openingHours: WeeklySchedule;
  slotIntervalMin: number;
  minAdvanceHours: number;
  cancelPolicyHours: number;
  requireFullRegistration: boolean;
  requireDeposit: boolean;
  depositPercent: number;
  onlineDiscountPercent: number;
  noShowRetentionPercent: number;
  vipSlotEnabled: boolean;
  vipSlotMarkupPercent: number;
  upsellEnabled: boolean;
  showSubscriptionClub: boolean;
  showProducts: boolean;
  showLoyaltyCard: boolean;
}

export function PersonalizationStudio({
  slug,
  initial,
  sampleService,
  planAllowsClub = true,
}: {
  slug: string;
  initial: PersonalizationInitialState;
  sampleService: { name: string; priceCents: number; durationMin: number };
  planAllowsClub?: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = React.useState<PersonalizationInitialState>({
    ...initial,
    whatsapp: formatWhatsAppBR(initial.whatsapp),
  });
  const [tab, setTab] = React.useState<
    "visual" | "marca" | "regras" | "modulos"
  >("visual");
  const [previewDevice, setPreviewDevice] = React.useState<
    "mobile" | "desktop"
  >("mobile");
  const [saving, setSaving] = React.useState(false);
  const [savedToast, setSavedToast] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  function updateField<K extends keyof PersonalizationInitialState>(
    key: K,
    value: PersonalizationInitialState[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSavedToast(false);
  }

  function handleFileToDataUri(
    e: React.ChangeEvent<HTMLInputElement>,
    field: "logoUrl" | "faviconUrl" | "bannerUrl"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateField(field, reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleModeSwitch(mode: "dark" | "light") {
    if (mode === "dark") {
      setForm((prev) => ({
        ...prev,
        themeMode: "dark",
        bgColor: "#0C0B09",
        surfaceColor: "#171512",
        textColor: "#FAFAF9",
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        themeMode: "light",
        bgColor: "#F8FAFC",
        surfaceColor: "#FFFFFF",
        textColor: "#0F172A",
      }));
    }
  }

  function updateDaySchedule(
    dayKey: string,
    patch: Partial<{ enabled: boolean; open: string; close: string }>
  ) {
    setForm((prev) => ({
      ...prev,
      openingHours: {
        ...prev.openingHours,
        [dayKey]: {
          ...(prev.openingHours[dayKey] || {
            enabled: true,
            open: "09:00",
            close: "20:00",
          }),
          ...patch,
        },
      },
    }));
  }

  async function handleSave() {
    setSaving(true);
    setErrorMsg(null);
    setSavedToast(false);

    try {
      const res = await fetch(`/api/tenant/${slug}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Erro ao salvar alterações.");
        setSaving(false);
        return;
      }
      setSavedToast(true);
      setSaving(false);
      router.refresh();
    } catch {
      setErrorMsg("Falha de conexão ao salvar configurações.");
      setSaving(false);
    }
  }

  const previewCssVars = computeThemeCssVars({
    themeMode: form.themeMode,
    primaryColor: form.primaryColor,
    secondaryColor: form.secondaryColor,
    bgColor: form.bgColor,
    surfaceColor: form.surfaceColor,
    textColor: form.textColor,
    fontPreset: form.fontPreset,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 font-sans text-slate-900 sm:px-6">
      {/* Barra Superior de Ação */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Estúdio White-Label & Regras da Loja
          </h2>
          <p className="text-xs text-slate-500">
            Altere cores, tipografia, horários e alavancas de receita com preview
            instantâneo ao lado.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {savedToast && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              Publicado em /{slug}!
            </span>
          )}
          <Link
            href={`/${slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Abrir /{slug}
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white shadow hover:bg-slate-800 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Salvando..." : "Salvar e Publicar"}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {errorMsg}
        </div>
      )}

      {/* SPLIT-SCREEN: CONTROLES (ESQUERDA) + LIVE PREVIEW (DIREITA) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Coluna Esquerda: Formulário em 4 Abas */}
        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 sm:grid-cols-4">
            {[
              { id: "visual", label: "Identidade Visual", icon: Palette },
              { id: "marca", label: "Marca & Horários", icon: Store },
              { id: "regras", label: "Regras & Receita", icon: Sliders },
              { id: "modulos", label: "Módulos Vitrine", icon: LayoutGrid },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setTab(t.id as "visual" | "marca" | "regras" | "modulos")
                  }
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                    active
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* ABA 1: IDENTIDADE VISUAL */}
          {tab === "visual" && (
            <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              {/* Presets Rápidos */}
              <div>
                <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Paletas Prontas (1 clique)
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          themeMode: p.themeMode,
                          primaryColor: p.primaryColor,
                          secondaryColor: p.secondaryColor,
                          bgColor: p.bgColor,
                          surfaceColor: p.surfaceColor,
                          textColor: p.textColor,
                          fontPreset: p.fontPreset,
                        }))
                      }
                      className="flex flex-col items-start rounded-xl border border-slate-200 p-2.5 text-left text-xs font-bold hover:border-slate-400"
                    >
                      <div className="mb-1.5 flex items-center gap-1">
                        <span
                          className="h-4 w-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: p.primaryColor }}
                        />
                        <span
                          className="h-4 w-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: p.bgColor }}
                        />
                      </div>
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Alternância Claro / Escuro */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Modo de Tema Base
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleModeSwitch("dark")}
                      className={`rounded-xl border py-2 text-xs font-bold ${
                        form.themeMode === "dark"
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      Tema Escuro
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModeSwitch("light")}
                      className={`rounded-xl border py-2 text-xs font-bold ${
                        form.themeMode === "light"
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      Tema Claro
                    </button>
                  </div>
                </div>

                {/* Preset Tipografia */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Estilo de Tipografia
                  </label>
                  <select
                    value={form.fontPreset}
                    onChange={(e) =>
                      updateField("fontPreset", e.target.value as FontPreset)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="vintage">
                      Clássica / Vintage (Playfair Serif)
                    </option>
                    <option value="modern">
                      Moderna / Urbana (Space Grotesk)
                    </option>
                    <option value="minimal">Minimalista Clean (Inter)</option>
                  </select>
                </div>
              </div>

              {/* Seletores de Cores CSS Variables */}
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Paleta Customizada (CSS Variables do Tenant)
                </label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {(
                    [
                      ["primaryColor", "Primária"],
                      ["secondaryColor", "Secundária"],
                      ["bgColor", "Fundo"],
                      ["surfaceColor", "Superfície"],
                      ["textColor", "Texto"],
                    ] as const
                  ).map(([field, label]) => (
                    <div
                      key={field}
                      className="rounded-xl border border-slate-200 p-2.5"
                    >
                      <span className="block text-[11px] font-bold text-slate-500">
                        {label}
                      </span>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <input
                          type="color"
                          value={
                            /^#[0-9A-Fa-f]{6}$/.test(form[field])
                              ? form[field]
                              : "#000000"
                          }
                          onChange={(e) => updateField(field, e.target.value)}
                          className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                        <input
                          type="text"
                          value={form[field]}
                          onChange={(e) => updateField(field, e.target.value)}
                          className="w-full font-mono text-[11px] font-semibold uppercase outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Upload / URL de Logo, Favicon e Banner */}
              <div className="grid gap-4 sm:grid-cols-3">
                {(
                  [
                    ["logoUrl", "Logo da Loja"],
                    ["faviconUrl", "Favicon"],
                    ["bannerUrl", "Banner de Capa"],
                  ] as const
                ).map(([field, title]) => (
                  <div
                    key={field}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <label className="block text-xs font-bold text-slate-700">
                      {title}
                    </label>
                    <input
                      type="text"
                      placeholder="https://... ou envie arquivo"
                      value={form[field]}
                      onChange={(e) => updateField(field, e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                    />
                    <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                      <Upload className="h-3 w-3" />
                      Enviar imagem
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileToDataUri(e, field)}
                        className="hidden"
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ABA 2: MARCA, CONTATO & HORÁRIOS */}
          {tab === "marca" && (
            <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Nome da Barbearia
                  </label>
                  <input
                    type="text"
                    value={form.tenantName}
                    onChange={(e) => updateField("tenantName", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    WhatsApp (Botão Flutuante & Confirmações)
                  </label>
                  <input
                    type="text"
                    value={form.whatsapp}
                    onChange={(e) =>
                      updateField("whatsapp", formatWhatsAppBR(e.target.value))
                    }
                    placeholder="(11) 99999-9999"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Slogan / Frase de Destaque
                </label>
                <input
                  type="text"
                  value={form.slogan}
                  onChange={(e) => updateField("slogan", e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Endereço Físico
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Instagram
                  </label>
                  <input
                    type="text"
                    value={form.instagram}
                    onChange={(e) => updateField("instagram", e.target.value)}
                    placeholder="@suabarbearia"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Link do Google Maps
                </label>
                <input
                  type="text"
                  value={form.googleMapsUrl}
                  onChange={(e) => updateField("googleMapsUrl", e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              {/* Horários por Dia da Semana */}
              <div className="pt-2">
                <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Horários de Funcionamento por Dia
                </p>
                <div className="space-y-2">
                  {WEEKDAYS_PT.map(({ key, label }) => {
                    const day = form.openingHours[key] || {
                      enabled: false,
                      open: "09:00",
                      close: "19:00",
                    };
                    return (
                      <div
                        key={key}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      >
                        <label className="flex items-center gap-2 font-bold">
                          <input
                            type="checkbox"
                            checked={day.enabled}
                            onChange={(e) =>
                              updateDaySchedule(key, {
                                enabled: e.target.checked,
                              })
                            }
                            className="h-4 w-4 rounded accent-slate-900"
                          />
                          <span>{label}</span>
                        </label>
                        {day.enabled ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={day.open}
                              onChange={(e) =>
                                updateDaySchedule(key, { open: e.target.value })
                              }
                              className="rounded-lg border border-slate-200 px-2 py-1"
                            />
                            <span>até</span>
                            <input
                              type="time"
                              value={day.close}
                              onChange={(e) =>
                                updateDaySchedule(key, { close: e.target.value })
                              }
                              className="rounded-lg border border-slate-200 px-2 py-1"
                            />
                          </div>
                        ) : (
                          <span className="text-slate-400">Fechado</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: REGRAS DE NEGÓCIO & ALAVANCAS DE RECEITA */}
          {tab === "regras" && (
            <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700">
                  Grade de Intervalos da Agenda
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[15, 30, 45, 60].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => updateField("slotIntervalMin", min)}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                        form.slotIntervalMin === min
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700"
                      }`}
                    >
                      {min} min
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Antecedência mínima para agendar (horas)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={72}
                    value={form.minAdvanceHours}
                    onChange={(e) =>
                      updateField("minAdvanceHours", Number(e.target.value))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Política de cancelamento gratuito (horas antes)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={72}
                    value={form.cancelPolicyHours}
                    onChange={(e) =>
                      updateField("cancelPolicyHours", Number(e.target.value))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Alavancas de Alta Performance */}
              <div className="grid gap-4 rounded-2xl border border-amber-200 bg-amber-50/50 p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-800">
                    Desconto Inteligente Pix Online (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={form.onlineDiscountPercent}
                    onChange={(e) =>
                      updateField(
                        "onlineDiscountPercent",
                        Number(e.target.value)
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-800">
                    Proteção Antifalta (% retido; resto vira crédito)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.noShowRetentionPercent}
                    onChange={(e) =>
                      updateField(
                        "noShowRetentionPercent",
                        Number(e.target.value)
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">
                      Ativar Horário VIP (Peak Pricing)
                    </p>
                    <p className="text-slate-500">
                      Adiciona +{form.vipSlotMarkupPercent}% automaticamente em
                      horários nobres (12h, após 18h e sábado de manhã).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.vipSlotEnabled}
                    onChange={(e) =>
                      updateField("vipSlotEnabled", e.target.checked)
                    }
                    className="h-5 w-5 accent-slate-900"
                  />
                </label>

                <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">
                      Exigir cadastro completo com CPF no agendamento
                    </p>
                    <p className="text-slate-500">
                      Quando desligado, pede apenas Nome + WhatsApp para conversão
                      rápida.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.requireFullRegistration}
                    onChange={(e) =>
                      updateField("requireFullRegistration", e.target.checked)
                    }
                    className="h-5 w-5 accent-slate-900"
                  />
                </label>

                <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">
                      Exigir pré-pagamento Pix Online para reservar
                    </p>
                    <p className="text-slate-500">
                      Oculta a opção &quot;Pagar na Barbearia&quot; e zera faltas.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.requireDeposit}
                    onChange={(e) =>
                      updateField("requireDeposit", e.target.checked)
                    }
                    className="h-5 w-5 accent-slate-900"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ABA 4: MÓDULOS DA VITRINE */}
          {tab === "modulos" && (
            <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              {(
                [
                  [
                    "showSubscriptionClub",
                    "Exibir Clube de Assinatura na Vitrine",
                    "Mostra os planos mensais recorrentes na página pública.",
                  ],
                  [
                    "showProducts",
                    "Exibir Catálogo de Produtos em Loja",
                    "Apresenta pomadas, óleos e itens de barbearia na vitrine.",
                  ],
                  [
                    "upsellEnabled",
                    "Sugestão de Produto no Checkout (Upsell em 1 Toque)",
                    "Oferece adicionar um produto complementar no Passo 4 do agendamento.",
                  ],
                  [
                    "showLoyaltyCard",
                    "Ativar Programa de Cartão Fidelidade Digital",
                    "Exibe os 10 selos de fidelidade para retenção de clientes.",
                  ],
                ] as const
              ).map(([field, title, desc]) => {
                const lockedByPlan =
                  field === "showSubscriptionClub" && !planAllowsClub;
                return (
                  <label
                    key={field}
                    className={`flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-xs ${
                      lockedByPlan
                        ? "cursor-not-allowed bg-slate-50 opacity-75"
                        : "cursor-pointer hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900">{title}</p>
                        {lockedByPlan && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Plano Premium
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-slate-500">{desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      disabled={lockedByPlan}
                      checked={lockedByPlan ? false : form[field]}
                      onChange={(e) => updateField(field, e.target.checked)}
                      className="h-5 w-5 accent-slate-900 disabled:opacity-40"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Coluna Direita: LIVE PREVIEW SPLIT-SCREEN EM TEMPO REAL */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 rounded-3xl border border-slate-200 bg-slate-900 p-4 text-white shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                ● Live Preview • /{slug}
              </span>
              <div className="inline-flex rounded-xl bg-slate-800 p-1">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    previewDevice === "mobile"
                      ? "bg-white text-slate-900"
                      : "text-slate-300"
                  }`}
                >
                  <Smartphone className="h-3 w-3" />
                  Mobile
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    previewDevice === "desktop"
                      ? "bg-white text-slate-900"
                      : "text-slate-300"
                  }`}
                >
                  <Monitor className="h-3 w-3" />
                  Wide
                </button>
              </div>
            </div>

            {/* Mockup Dinâmico com CSS Variables Reais */}
            <div
              className={`mx-auto overflow-hidden rounded-[28px] border-4 border-slate-800 shadow-2xl transition-all ${
                previewDevice === "mobile" ? "max-w-[360px]" : "w-full"
              }`}
            >
              <div
                style={previewCssVars}
                className="relative max-h-[600px] overflow-y-auto bg-wl-bg pb-16 text-wl-text font-body"
              >
                {/* Header Mockup */}
                <div className="flex items-center justify-between border-b border-wl-border bg-wl-surface px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {form.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={form.logoUrl}
                        alt="Logo"
                        className="h-8 w-8 rounded-xl object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-8 w-8 items-center justify-center rounded-xl font-heading text-sm font-bold"
                        style={{
                          backgroundColor: "var(--wl-primary)",
                          color: "var(--wl-primary-fg)",
                        }}
                      >
                        {form.tenantName.slice(0, 1) || "B"}
                      </div>
                    )}
                    <div>
                      <p className="font-heading text-xs font-bold leading-tight">
                        {form.tenantName || "Sua Barbearia"}
                      </p>
                      <p className="text-[10px] text-wl-muted">
                        Grade {form.slotIntervalMin} min
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg border border-wl-border px-2 py-1 text-[10px] font-semibold">
                    Minha Conta
                  </span>
                </div>

                {/* Banner & Hero */}
                <div className="p-3.5">
                  <div className="overflow-hidden rounded-2xl border border-wl-border bg-wl-surface">
                    {form.bannerUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={form.bannerUrl}
                        alt="Banner"
                        className="h-24 w-full object-cover"
                      />
                    )}
                    <div className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: "var(--wl-primary)",
                            color: "var(--wl-primary-fg)",
                          }}
                        >
                          <Sparkles className="h-2.5 w-2.5" />
                          Hora Marcada
                        </span>
                        {form.onlineDiscountPercent > 0 && (
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                            -{form.onlineDiscountPercent}% Pix
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2.5 font-heading text-base font-bold leading-snug">
                        {form.slogan || "Estilo e precisão em cada detalhe."}
                      </h3>

                      {form.address && (
                        <p className="mt-2 flex items-center gap-1 text-[10px] text-wl-muted">
                          <MapPin
                            className="h-3 w-3 shrink-0"
                            style={{ color: "var(--wl-primary)" }}
                          />
                          <span className="truncate">{form.address}</span>
                        </p>
                      )}
                      {form.instagram && (
                        <p className="mt-1 flex items-center gap-1 text-[10px] text-wl-muted">
                          <Instagram className="h-3 w-3 shrink-0" />
                          <span>{form.instagram}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Serviço Preview */}
                  <div className="mt-3 rounded-2xl border border-wl-border bg-wl-surface p-3.5">
                    <p className="font-heading text-xs font-bold">
                      Agendar Horário (4 Passos)
                    </p>
                    <div className="mt-2 flex items-center justify-between rounded-xl border border-wl-border bg-wl-bg p-2.5">
                      <div>
                        <p className="font-heading text-xs font-bold">
                          {sampleService.name}
                        </p>
                        <p
                          className="text-[11px] font-extrabold"
                          style={{ color: "var(--wl-primary)" }}
                        >
                          {formatCurrencyBRL(sampleService.priceCents)} •{" "}
                          {sampleService.durationMin} min
                        </p>
                      </div>
                      <span
                        className="rounded-lg px-2.5 py-1 text-[10px] font-extrabold"
                        style={{
                          backgroundColor: "var(--wl-primary)",
                          color: "var(--wl-primary-fg)",
                        }}
                      >
                        Agendar
                      </span>
                    </div>
                  </div>

                  {/* Módulos Ativos Preview */}
                  <div className="mt-3 space-y-2">
                    {form.showSubscriptionClub && planAllowsClub && (
                      <div className="flex items-center gap-2 rounded-xl border border-wl-border bg-wl-surface p-2.5 text-[11px]">
                        <Crown
                          className="h-4 w-4 shrink-0"
                          style={{ color: "var(--wl-primary)" }}
                        />
                        <span className="font-heading font-bold">
                          Clube de Assinatura Ativo
                        </span>
                      </div>
                    )}
                    {form.showLoyaltyCard && (
                      <div className="flex items-center gap-2 rounded-xl border border-wl-border bg-wl-surface p-2.5 text-[11px]">
                        <Award
                          className="h-4 w-4 shrink-0"
                          style={{ color: "var(--wl-primary)" }}
                        />
                        <span className="font-heading font-bold">
                          Cartão Fidelidade Digital (10 selos)
                        </span>
                      </div>
                    )}
                    {form.showProducts && (
                      <div className="flex items-center gap-2 rounded-xl border border-wl-border bg-wl-surface p-2.5 text-[11px]">
                        <ShoppingBag
                          className="h-4 w-4 shrink-0"
                          style={{ color: "var(--wl-primary)" }}
                        />
                        <span className="font-heading font-bold">
                          Vitrine de Produtos{" "}
                          {form.upsellEnabled ? "+ Upsell Checkout" : ""}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Floating WhatsApp Preview */}
                {form.whatsapp && (
                  <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 text-[10px] font-bold text-white shadow">
                    <MessageCircle className="h-3 w-3" />
                    WhatsApp
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
