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
  MapPin,
  Instagram,
  Crown,
  ShoppingBag,
  Award,
  ExternalLink,
  Clock,
  ShieldCheck,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import type { FontPreset, WeeklySchedule } from "@/lib/db/schema";
import { computeThemeCssVars } from "@/components/white-label/tenant-theme-provider";
import { getWcagStatus } from "@/lib/theme/colors";
import { formatCurrencyBRL, formatWhatsAppBR } from "@/lib/formatters/br";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";

const COLOR_PRESETS = [
  {
    name: "Ouro Vintage 1920",
    style: "Clássica · Luxo",
    themeMode: "dark" as const,
    primaryColor: "#D4AF37",
    secondaryColor: "#B45309",
    bgColor: "#0C0B09",
    surfaceColor: "#161411",
    textColor: "#FAFAF9",
    fontPreset: "vintage" as FontPreset,
  },
  {
    name: "Studio Urbano Clean",
    style: "Minimal · Claro",
    themeMode: "light" as const,
    primaryColor: "#1D4ED8",
    secondaryColor: "#0F172A",
    bgColor: "#F8FAFC",
    surfaceColor: "#FFFFFF",
    textColor: "#0F172A",
    fontPreset: "modern" as FontPreset,
  },
  {
    name: "Speakeasy Esmeralda",
    style: "Boutique · Escuro",
    themeMode: "dark" as const,
    primaryColor: "#10B981",
    secondaryColor: "#047857",
    bgColor: "#090E0C",
    surfaceColor: "#121A16",
    textColor: "#F4FBF7",
    fontPreset: "vintage" as FontPreset,
  },
  {
    name: "Editorial Minimal",
    style: "Monocromático",
    themeMode: "light" as const,
    primaryColor: "#111111",
    secondaryColor: "#B45309",
    bgColor: "#FAF9F5",
    surfaceColor: "#FFFFFF",
    textColor: "#111111",
    fontPreset: "minimal" as FontPreset,
  },
  {
    name: "Cobre Obsidian",
    style: "Contemporâneo",
    themeMode: "dark" as const,
    primaryColor: "#D97742",
    secondaryColor: "#9A3412",
    bgColor: "#0E0D0C",
    surfaceColor: "#191715",
    textColor: "#F7F5F2",
    fontPreset: "modern" as FontPreset,
  },
  {
    name: "Areia & Espresso",
    style: "Editorial Quente",
    themeMode: "light" as const,
    primaryColor: "#78350F",
    secondaryColor: "#B45309",
    bgColor: "#F6F2EB",
    surfaceColor: "#FFFDF9",
    textColor: "#1C1917",
    fontPreset: "vintage" as FontPreset,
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
  sampleServices,
  planAllowsClub = true,
}: {
  slug: string;
  initial: PersonalizationInitialState;
  sampleServices: Array<{
    name: string;
    priceCents: number;
    durationMin: number;
    isCombo: boolean;
  }>;
  planAllowsClub?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const initialNormalized = React.useMemo(
    () => ({
      ...initial,
      whatsapp: formatWhatsAppBR(initial.whatsapp),
    }),
    [initial]
  );

  const [form, setForm] =
    React.useState<PersonalizationInitialState>(initialNormalized);
  const [tab, setTab] = React.useState<
    "visual" | "marca" | "regras" | "modulos"
  >("visual");
  const [previewDevice, setPreviewDevice] = React.useState<
    "mobile" | "desktop"
  >("mobile");
  const [saving, setSaving] = React.useState(false);
  const [dirty, setDirty] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  function updateField<K extends keyof PersonalizationInitialState>(
    key: K,
    value: PersonalizationInitialState[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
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
    setDirty(true);
    if (mode === "dark") {
      setForm((prev) => ({
        ...prev,
        themeMode: "dark",
        bgColor: "#0C0B09",
        surfaceColor: "#161411",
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
    setDirty(true);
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

    try {
      const res = await fetch(`/api/tenant/${slug}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Erro ao salvar alterações.");
        toast({
          title: "Não foi possível salvar",
          description: data.error || "Verifique os campos informados.",
          type: "error",
        });
        setSaving(false);
        return;
      }
      setDirty(false);
      setSaving(false);
      toast({
        title: "Vitrine atualizada com sucesso",
        description: `As novas configurações já estão no ar em /${slug}.`,
      });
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

  const textContrast = getWcagStatus(form.textColor, form.bgColor);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 font-sans text-stone-900 sm:px-6 lg:px-8">
      {/* Barra Superior de Ação */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-soft-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-stone-950">
              Estúdio da Marca
            </h1>
            {dirty && <Badge variant="warning">Alterações não salvas</Badge>}
          </div>
          <p className="mt-0.5 text-xs text-stone-500">
            Personalize visual, fotografia, horários e alavancas comerciais com
            visualização instantânea.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dirty && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setForm(initialNormalized);
                setDirty(false);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Descartar
            </Button>
          )}
          <Link
            href={`/${slug}`}
            target="_blank"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
          >
            Abrir Vitrine
            <ExternalLink className="h-3.5 w-3.5 text-stone-400" />
          </Link>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="h-9 px-4"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Publicando..." : "Publicar alterações"}
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Split Screen: Editor (7) + Live Preview (5) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* Abas */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-stone-200/80 bg-white p-1.5 shadow-soft-sm sm:grid-cols-4">
            {[
              { id: "visual" as const, label: "Cores & Estilo", icon: Palette },
              { id: "marca" as const, label: "Marca & Fotos", icon: Store },
              { id: "regras" as const, label: "Agenda & Regras", icon: Sliders },
              { id: "modulos" as const, label: "Módulos", icon: LayoutGrid },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    active
                      ? "bg-stone-950 text-white shadow-sm"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-950"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* ABA 1: VISUAL & TEMAS */}
          {tab === "visual" && (
            <div className="animate-fade-in space-y-6 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-soft-sm">
              {/* Presets Curados */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-semibold text-stone-900">
                    Temas Prontos por Estilo
                  </p>
                  <span className="text-[11px] text-stone-400">
                    Aplique em 1 clique
                  </span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {COLOR_PRESETS.map((preset) => {
                    const isCurrent =
                      form.primaryColor.toLowerCase() ===
                        preset.primaryColor.toLowerCase() &&
                      form.bgColor.toLowerCase() ===
                        preset.bgColor.toLowerCase();
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          setDirty(true);
                          setForm((prev) => ({
                            ...prev,
                            themeMode: preset.themeMode,
                            primaryColor: preset.primaryColor,
                            secondaryColor: preset.secondaryColor,
                            bgColor: preset.bgColor,
                            surfaceColor: preset.surfaceColor,
                            textColor: preset.textColor,
                            fontPreset: preset.fontPreset,
                          }));
                        }}
                        className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                          isCurrent
                            ? "border-stone-950 bg-stone-50 ring-1 ring-stone-950"
                            : "border-stone-200 hover:border-stone-400"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: preset.bgColor }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: preset.surfaceColor }}
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: preset.primaryColor }}
                          />
                        </div>
                        <div className="mt-2.5">
                          <p className="text-xs font-semibold text-stone-950">
                            {preset.name}
                          </p>
                          <p className="text-[10px] text-stone-500">
                            {preset.style}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Modo Claro vs Escuro + Indicador WCAG */}
              <div className="grid gap-4 border-t border-stone-100 pt-5 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold text-stone-900">
                    Polaridade do Tema
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleModeSwitch("dark")}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        form.themeMode === "dark"
                          ? "border-stone-950 bg-stone-950 text-white"
                          : "border-stone-200 text-stone-700 hover:bg-stone-50"
                      }`}
                    >
                      Modo Escuro
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModeSwitch("light")}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        form.themeMode === "light"
                          ? "border-stone-950 bg-stone-950 text-white"
                          : "border-stone-200 text-stone-700 hover:bg-stone-50"
                      }`}
                    >
                      Modo Claro
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200/80 bg-stone-50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-800">
                      Legibilidade (WCAG)
                    </span>
                    <Badge
                      variant={
                        textContrast.level === "LOW" ? "destructive" : "success"
                      }
                    >
                      {textContrast.level === "LOW" ? (
                        <AlertTriangle className="h-3 w-3" />
                      ) : (
                        <ShieldCheck className="h-3 w-3" />
                      )}
                      {textContrast.level} · {textContrast.ratio}:1
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-[11px] text-stone-500">
                    {textContrast.level === "LOW"
                      ? "Atenção: contraste baixo entre fundo e texto. Ajuste as cores para facilitar a leitura."
                      : "Ótima legibilidade garantida para celulares sob sol ou ambiente interno."}
                  </p>
                </div>
              </div>

              {/* Pickers de Cor */}
              <div className="grid gap-3 border-t border-stone-100 pt-5 sm:grid-cols-2">
                {(
                  [
                    ["primaryColor", "Cor Principal (Botões & Destaque)"],
                    ["bgColor", "Fundo da Página"],
                    ["surfaceColor", "Superfície dos Cartões"],
                    ["textColor", "Cor do Texto Principal"],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center justify-between gap-3 rounded-xl border border-stone-200/80 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium text-stone-700">{label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] uppercase text-stone-500">
                        {form[field]}
                      </span>
                      <input
                        type="color"
                        value={form[field]}
                        onChange={(e) => updateField(field, e.target.value)}
                        className="h-8 w-8 cursor-pointer rounded-lg border border-stone-200 bg-transparent p-0.5"
                      />
                    </div>
                  </label>
                ))}
              </div>

              {/* Tipografia */}
              <div className="border-t border-stone-100 pt-5">
                <p className="mb-2.5 text-xs font-semibold text-stone-900">
                  Família Tipográfica
                </p>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {[
                    {
                      id: "vintage" as const,
                      name: "Clássica Editorial",
                      sub: "Playfair Display + Jakarta",
                    },
                    {
                      id: "modern" as const,
                      name: "Urbana Contemporânea",
                      sub: "Space Grotesk + Inter",
                    },
                    {
                      id: "minimal" as const,
                      name: "Clean Minimalista",
                      sub: "Plus Jakarta + Inter",
                    },
                  ].map((font) => (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => updateField("fontPreset", font.id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        form.fontPreset === font.id
                          ? "border-stone-950 bg-stone-950 text-white"
                          : "border-stone-200 text-stone-800 hover:bg-stone-50"
                      }`}
                    >
                      <p className="text-xs font-semibold">{font.name}</p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          form.fontPreset === font.id
                            ? "text-stone-300"
                            : "text-stone-500"
                        }`}
                      >
                        {font.sub}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ABA 2: MARCA & FOTOS */}
          {tab === "marca" && (
            <div className="animate-fade-in space-y-5 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-soft-sm">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    Nome da Barbearia
                  </label>
                  <Input
                    value={form.tenantName}
                    onChange={(e) => updateField("tenantName", e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    WhatsApp Comercial
                  </label>
                  <Input
                    value={form.whatsapp}
                    onChange={(e) =>
                      updateField("whatsapp", formatWhatsAppBR(e.target.value))
                    }
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                  Slogan / Frase de Apresentação
                </label>
                <Input
                  value={form.slogan}
                  onChange={(e) => updateField("slogan", e.target.value)}
                  placeholder="Ex: Tradição clássica e corte sob medida."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    Endereço da Unidade
                  </label>
                  <Input
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    Instagram
                  </label>
                  <Input
                    value={form.instagram}
                    onChange={(e) => updateField("instagram", e.target.value)}
                    placeholder="@suabarbearia"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                  Link do Google Maps
                </label>
                <Input
                  value={form.googleMapsUrl}
                  onChange={(e) => updateField("googleMapsUrl", e.target.value)}
                />
              </div>

              {/* Uploads Visuais */}
              <div className="grid gap-4 border-t border-stone-100 pt-5 sm:grid-cols-2">
                <div className="rounded-xl border border-stone-200/80 p-4">
                  <p className="text-xs font-semibold text-stone-900">
                    Logotipo (Quadrado)
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500">
                    Aparece no topo da vitrine e no cabeçalho do app.
                  </p>
                  <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100">
                    <Upload className="h-3.5 w-3.5" />
                    Enviar logotipo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileToDataUri(e, "logoUrl")}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="rounded-xl border border-stone-200/80 p-4">
                  <p className="text-xs font-semibold text-stone-900">
                    Foto de Capa (Hero 16:9)
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500">
                    Foto do ambiente da barbearia para primeira impressão.
                  </p>
                  <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100">
                    <Upload className="h-3.5 w-3.5" />
                    Enviar foto de capa
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileToDataUri(e, "bannerUrl")}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: REGRAS OPERACIONAIS & ALAVANCAS */}
          {tab === "regras" && (
            <div className="animate-fade-in space-y-6 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-soft-sm">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    Intervalo da Agenda
                  </label>
                  <select
                    value={form.slotIntervalMin}
                    onChange={(e) =>
                      updateField("slotIntervalMin", Number(e.target.value))
                    }
                    className="h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 outline-none focus:border-stone-900"
                  >
                    {[15, 30, 45, 60].map((v) => (
                      <option key={v} value={v}>
                        A cada {v} minutos
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    Antecedência Mínima (h)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={72}
                    value={form.minAdvanceHours}
                    onChange={(e) =>
                      updateField("minAdvanceHours", Number(e.target.value))
                    }
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    Prazo Cancelamento (h)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={72}
                    value={form.cancelPolicyHours}
                    onChange={(e) =>
                      updateField("cancelPolicyHours", Number(e.target.value))
                    }
                  />
                </div>
              </div>

              <div className="grid gap-4 border-t border-stone-100 pt-5 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    Desconto Pix Online (%)
                  </label>
                  <Input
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
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    Retenção Antifalta (%)
                  </label>
                  <Input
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
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                    Adicional Horário VIP (%)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={form.vipSlotMarkupPercent}
                    onChange={(e) =>
                      updateField(
                        "vipSlotMarkupPercent",
                        Number(e.target.value)
                      )
                    }
                  />
                </div>
              </div>

              {/* Switches de Regras */}
              <div className="space-y-3 border-t border-stone-100 pt-5">
                {[
                  {
                    field: "vipSlotEnabled" as const,
                    title: "Ativar precificação dinâmica de Horário VIP",
                    desc: "Aplica acréscimo automático em horários de pico (almoço, fim de tarde e sábado).",
                  },
                  {
                    field: "requireFullRegistration" as const,
                    title: "Solicitar CPF no agendamento",
                    desc: "Exibe campo obrigatório de CPF para emissão fiscal ou cadastro completo.",
                  },
                  {
                    field: "requireDeposit" as const,
                    title: "Exigir pagamento antecipado no Pix Online",
                    desc: "Oculta a opção de pagar na barbearia e elimina faltas sem aviso.",
                  },
                ].map((item) => (
                  <div
                    key={item.field}
                    className="flex items-center justify-between gap-4 rounded-xl border border-stone-200/80 p-4"
                  >
                    <div>
                      <p className="text-xs font-semibold text-stone-950">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        {item.desc}
                      </p>
                    </div>
                    <Switch
                      checked={form[item.field]}
                      onCheckedChange={(v) => updateField(item.field, v)}
                      ariaLabel={item.title}
                    />
                  </div>
                ))}
              </div>

              {/* Horários por Dia da Semana */}
              <div className="border-t border-stone-100 pt-5">
                <p className="mb-3 text-xs font-semibold text-stone-900">
                  Expediente Semanal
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
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200/80 px-4 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={day.enabled}
                            onCheckedChange={(v) =>
                              updateDaySchedule(key, { enabled: v })
                            }
                            ariaLabel={`Abrir em ${label}`}
                          />
                          <span className="w-28 font-medium text-stone-900">
                            {label}
                          </span>
                        </div>
                        {day.enabled ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={day.open}
                              onChange={(e) =>
                                updateDaySchedule(key, { open: e.target.value })
                              }
                              className="h-8 rounded-lg border border-stone-200 px-2 text-xs tabular-nums"
                            />
                            <span className="text-stone-400">até</span>
                            <input
                              type="time"
                              value={day.close}
                              onChange={(e) =>
                                updateDaySchedule(key, {
                                  close: e.target.value,
                                })
                              }
                              className="h-8 rounded-lg border border-stone-200 px-2 text-xs tabular-nums"
                            />
                          </div>
                        ) : (
                          <span className="text-[11px] font-medium text-stone-400">
                            Fechado
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: MÓDULOS DA VITRINE */}
          {tab === "modulos" && (
            <div className="animate-fade-in space-y-3 rounded-2xl border border-stone-200/80 bg-white p-6 shadow-soft-sm">
              {(
                [
                  [
                    "showSubscriptionClub",
                    "Clube de Assinatura na Vitrine",
                    "Exibe aba dedicada com planos mensais recorrentes da unidade.",
                  ],
                  [
                    "showProducts",
                    "Boutique de Produtos",
                    "Apresenta pomadas, óleos e itens de barbearia com reserva online.",
                  ],
                  [
                    "upsellEnabled",
                    "Sugestão de Produto no Checkout (1 Toque)",
                    "Oferece adicionar produto complementar antes de concluir a reserva.",
                  ],
                  [
                    "showLoyaltyCard",
                    "Cartão Fidelidade Digital (10 Selos)",
                    "Exibe progresso de selos e corte cortesia na área do cliente.",
                  ],
                ] as const
              ).map(([field, title, desc]) => {
                const lockedByPlan =
                  field === "showSubscriptionClub" && !planAllowsClub;
                return (
                  <div
                    key={field}
                    className={`flex items-center justify-between gap-4 rounded-xl border border-stone-200/80 p-4 ${
                      lockedByPlan ? "bg-stone-50 opacity-70" : ""
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-stone-950">
                          {title}
                        </p>
                        {lockedByPlan && (
                          <Badge variant="warning">Plano Premium</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        {desc}
                      </p>
                    </div>
                    <Switch
                      disabled={lockedByPlan}
                      checked={lockedByPlan ? false : form[field]}
                      onCheckedChange={(v) => updateField(field, v)}
                      ariaLabel={title}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* COLUNA DIREITA: LIVE PREVIEW REALISTA */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 rounded-3xl border border-stone-800 bg-stone-950 p-4 text-white shadow-2xl">
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-300">
                  Pré-visualização · /{slug}
                </span>
              </div>
              <div className="inline-flex rounded-xl bg-white/10 p-1">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    previewDevice === "mobile"
                      ? "bg-white text-stone-950"
                      : "text-stone-300 hover:text-white"
                  }`}
                >
                  <Smartphone className="h-3 w-3" />
                  Celular
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    previewDevice === "desktop"
                      ? "bg-white text-stone-950"
                      : "text-stone-300 hover:text-white"
                  }`}
                >
                  <Monitor className="h-3 w-3" />
                  Desktop
                </button>
              </div>
            </div>

            <div
              className={`mx-auto overflow-hidden rounded-[28px] border-[6px] border-stone-800 shadow-2xl transition-all duration-300 ${
                previewDevice === "mobile" ? "max-w-[350px]" : "w-full"
              }`}
            >
              <div
                style={previewCssVars}
                className="relative max-h-[620px] overflow-y-auto bg-wl-bg pb-16 text-wl-text font-body"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-wl-border bg-wl-bg/90 px-4 py-3 backdrop-blur-md">
                  <div className="flex items-center gap-2">
                    {form.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={form.logoUrl}
                        alt="Logo"
                        className="h-7 w-7 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-wl-primary font-heading text-xs font-bold text-wl-primary-fg">
                        {form.tenantName.slice(0, 1) || "B"}
                      </div>
                    )}
                    <p className="font-heading text-xs font-semibold leading-tight">
                      {form.tenantName || "Sua Barbearia"}
                    </p>
                  </div>
                  <span className="rounded-lg border border-wl-border bg-wl-surface px-2 py-1 text-[10px] font-semibold">
                    Minha Conta
                  </span>
                </div>

                {/* Hero Fotográfico */}
                <div className="relative">
                  <div className="relative h-32 w-full overflow-hidden bg-wl-surface">
                    {form.bannerUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={form.bannerUrl}
                        alt="Capa"
                        className="h-full w-full object-cover"
                      />
                    )}
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(0,0,0,0.15) 0%, var(--wl-bg) 100%)",
                      }}
                    />
                  </div>
                  <div className="relative -mt-10 px-4">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[9px] font-medium text-white backdrop-blur">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Aberto agora
                      </span>
                      {form.onlineDiscountPercent > 0 && (
                        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-semibold text-emerald-400">
                          -{form.onlineDiscountPercent}% Pix
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-heading text-lg font-semibold leading-tight">
                      {form.tenantName || "Sua Barbearia"}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-wl-muted">
                      {form.slogan || "Estilo e precisão em cada atendimento."}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-wl-muted">
                      {form.address && (
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0 text-wl-primary" />
                          <span className="truncate">{form.address}</span>
                        </span>
                      )}
                      {form.instagram && (
                        <span className="flex items-center gap-1">
                          <Instagram className="h-3 w-3 text-wl-primary" />
                          {form.instagram}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Abas Preview */}
                <div className="mt-4 flex gap-1.5 border-y border-wl-border px-4 py-2.5 text-[10px] font-semibold">
                  <span className="rounded-lg bg-wl-primary px-2.5 py-1 text-wl-primary-fg">
                    Agendar
                  </span>
                  {form.showSubscriptionClub && planAllowsClub && (
                    <span className="rounded-lg border border-wl-border bg-wl-surface px-2.5 py-1 text-wl-muted">
                      Clube
                    </span>
                  )}
                  {form.showProducts && (
                    <span className="rounded-lg border border-wl-border bg-wl-surface px-2.5 py-1 text-wl-muted">
                      Produtos
                    </span>
                  )}
                  <span className="rounded-lg border border-wl-border bg-wl-surface px-2.5 py-1 text-wl-muted">
                    Equipe
                  </span>
                </div>

                {/* Serviços Preview */}
                <div className="space-y-2.5 p-4">
                  <p className="font-heading text-xs font-semibold">
                    Escolha os serviços
                  </p>
                  {sampleServices.map((svc, idx) => (
                    <div
                      key={svc.name}
                      className={`flex items-center justify-between rounded-xl border p-3 ${
                        idx === 0
                          ? "border-wl-primary bg-wl-primary-soft"
                          : "border-wl-border bg-wl-surface"
                      }`}
                    >
                      <div>
                        <p className="font-heading text-xs font-semibold">
                          {svc.name}
                        </p>
                        <p className="mt-0.5 flex items-center gap-2 text-[10px] tabular-nums">
                          <span className="font-semibold text-wl-primary">
                            {formatCurrencyBRL(svc.priceCents)}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-wl-muted">
                            <Clock className="h-2.5 w-2.5" />
                            {svc.durationMin} min
                          </span>
                        </p>
                      </div>
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold ${
                          idx === 0
                            ? "bg-wl-primary text-wl-primary-fg"
                            : "border border-wl-border text-wl-muted"
                        }`}
                      >
                        {idx === 0 ? <Check className="h-3 w-3" /> : "+"}
                      </span>
                    </div>
                  ))}

                  {/* Módulos ativos */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {form.showSubscriptionClub && planAllowsClub && (
                      <div className="flex items-center gap-2 rounded-xl border border-wl-border bg-wl-surface p-2.5 text-[10px] font-semibold">
                        <Crown className="h-3.5 w-3.5 text-wl-primary" />
                        Clube Ativo
                      </div>
                    )}
                    {form.showLoyaltyCard && (
                      <div className="flex items-center gap-2 rounded-xl border border-wl-border bg-wl-surface p-2.5 text-[10px] font-semibold">
                        <Award className="h-3.5 w-3.5 text-wl-primary" />
                        Fidelidade
                      </div>
                    )}
                    {form.showProducts && (
                      <div className="flex items-center gap-2 rounded-xl border border-wl-border bg-wl-surface p-2.5 text-[10px] font-semibold">
                        <ShoppingBag className="h-3.5 w-3.5 text-wl-primary" />
                        Boutique
                      </div>
                    )}
                  </div>
                </div>

                {/* Sticky Bottom Bar Preview */}
                <div className="sticky bottom-0 flex items-center justify-between border-t border-wl-border bg-wl-surface/95 px-4 py-2.5 backdrop-blur-md">
                  <div>
                    <p className="text-[9px] text-wl-muted">1 serviço · 45 min</p>
                    <p className="text-xs font-bold tabular-nums text-wl-primary">
                      {formatCurrencyBRL(sampleServices[0]?.priceCents || 7500)}
                    </p>
                  </div>
                  <span className="rounded-xl bg-wl-primary px-3 py-1.5 text-[10px] font-semibold text-wl-primary-fg">
                    Continuar →
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
