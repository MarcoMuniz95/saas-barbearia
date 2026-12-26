"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Scissors,
  ShoppingBag,
  Users,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Clock,
  Sparkles,
  Package,
  Search,
  X,
} from "lucide-react";
import { formatCurrencyBRL } from "@/lib/formatters/br";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Modal } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

export interface CatalogServiceItem {
  id: string;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  durationMin: number;
  isCombo: boolean;
  featured: boolean;
  active: boolean;
}

export interface CatalogProductItem {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  stockQty: number;
  commissionPercent: number;
  imageUrl: string;
  active: boolean;
}

export interface CatalogBarberItem {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  avatarUrl: string;
  commissionType: "PERCENT" | "FIXED";
  commissionValue: number;
  active: boolean;
}

const CATEGORY_SUGGESTIONS = [
  "Cabelo",
  "Barba",
  "Combos",
  "Estética",
  "Tratamentos",
];

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function inputToCents(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, "").replace(",", ".");
  const parsed = parseFloat(cleaned);
  if (Number.isNaN(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

export function CatalogManager({
  slug,
  planName,
  maxBarbers,
  services,
  products,
  barbers,
}: {
  slug: string;
  planName: string;
  maxBarbers: number;
  services: CatalogServiceItem[];
  products: CatalogProductItem[];
  barbers: CatalogBarberItem[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [subTab, setSubTab] = React.useState<"services" | "products" | "barbers">(
    "services"
  );
  const [search, setSearch] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);

  // ==========================================================================
  // MODAL DE SERVIÇO
  // ==========================================================================
  const [serviceModalOpen, setServiceModalOpen] = React.useState(false);
  const [editingService, setEditingService] =
    React.useState<CatalogServiceItem | null>(null);
  const [svcName, setSvcName] = React.useState("");
  const [svcDesc, setSvcDesc] = React.useState("");
  const [svcCategory, setSvcCategory] = React.useState("Cabelo");
  const [svcPrice, setSvcPrice] = React.useState("70,00");
  const [svcDuration, setSvcDuration] = React.useState("45");
  const [svcCombo, setSvcCombo] = React.useState(false);
  const [svcFeatured, setSvcFeatured] = React.useState(false);
  const [svcActive, setSvcActive] = React.useState(true);
  const [savingService, setSavingService] = React.useState(false);

  // ==========================================================================
  // MODAL DE PRODUTO
  // ==========================================================================
  const [productModalOpen, setProductModalOpen] = React.useState(false);
  const [editingProduct, setEditingProduct] =
    React.useState<CatalogProductItem | null>(null);
  const [prodName, setProdName] = React.useState("");
  const [prodDesc, setProdDesc] = React.useState("");
  const [prodPrice, setProdPrice] = React.useState("50,00");
  const [prodStock, setProdStock] = React.useState("15");
  const [prodCommission, setProdCommission] = React.useState("10");
  const [prodImage, setProdImage] = React.useState("");
  const [prodActive, setProdActive] = React.useState(true);
  const [savingProduct, setSavingProduct] = React.useState(false);

  // ==========================================================================
  // MODAL DE PROFISSIONAL (BARBEIRO)
  // ==========================================================================
  const [barberModalOpen, setBarberModalOpen] = React.useState(false);
  const [editingBarber, setEditingBarber] =
    React.useState<CatalogBarberItem | null>(null);
  const [barberName, setBarberName] = React.useState("");
  const [barberSpecialty, setBarberSpecialty] = React.useState("");
  const [barberBio, setBarberBio] = React.useState("");
  const [barberAvatar, setBarberAvatar] = React.useState("");
  const [barberCommType, setBarberCommType] = React.useState<"PERCENT" | "FIXED">(
    "PERCENT"
  );
  const [barberCommVal, setBarberCommVal] = React.useState("50");
  const [barberActive, setBarberActive] = React.useState(true);
  const [savingBarber, setSavingBarber] = React.useState(false);

  // ==========================================================================
  // MODAL DE CONFIRMAÇÃO DE EXCLUSÃO
  // ==========================================================================
  const [deleteTarget, setDeleteTarget] = React.useState<{
    kind: "services" | "products" | "barbers";
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  function openNewService() {
    setEditingService(null);
    setSvcName("");
    setSvcDesc("");
    setSvcCategory("Cabelo");
    setSvcPrice("65,00");
    setSvcDuration("45");
    setSvcCombo(false);
    setSvcFeatured(false);
    setSvcActive(true);
    setServiceModalOpen(true);
  }

  function openEditService(item: CatalogServiceItem) {
    setEditingService(item);
    setSvcName(item.name);
    setSvcDesc(item.description);
    setSvcCategory(item.category);
    setSvcPrice(centsToInput(item.priceCents));
    setSvcDuration(String(item.durationMin));
    setSvcCombo(item.isCombo);
    setSvcFeatured(item.featured);
    setSvcActive(item.active);
    setServiceModalOpen(true);
  }

  function openNewProduct() {
    setEditingProduct(null);
    setProdName("");
    setProdDesc("");
    setProdPrice("49,90");
    setProdStock("15");
    setProdCommission("10");
    setProdImage("");
    setProdActive(true);
    setProductModalOpen(true);
  }

  function openEditProduct(item: CatalogProductItem) {
    setEditingProduct(item);
    setProdName(item.name);
    setProdDesc(item.description);
    setProdPrice(centsToInput(item.priceCents));
    setProdStock(String(item.stockQty));
    setProdCommission(String(item.commissionPercent));
    setProdImage(item.imageUrl);
    setProdActive(item.active);
    setProductModalOpen(true);
  }

  function openNewBarber() {
    setEditingBarber(null);
    setBarberName("");
    setBarberSpecialty("Cortes Clássicos & Fade");
    setBarberBio("");
    setBarberAvatar("");
    setBarberCommType("PERCENT");
    setBarberCommVal("50");
    setBarberActive(true);
    setBarberModalOpen(true);
  }

  function openEditBarber(item: CatalogBarberItem) {
    setEditingBarber(item);
    setBarberName(item.name);
    setBarberSpecialty(item.specialty);
    setBarberBio(item.bio);
    setBarberAvatar(item.avatarUrl);
    setBarberCommType(item.commissionType);
    setBarberCommVal(
      item.commissionType === "PERCENT"
        ? String(item.commissionValue)
        : centsToInput(item.commissionValue)
    );
    setBarberActive(item.active);
    setBarberModalOpen(true);
  }

  function handleImageUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (dataUri: string) => void
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setter(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function saveService(e: React.FormEvent) {
    e.preventDefault();
    const priceCents = inputToCents(svcPrice);
    const durationMin = parseInt(svcDuration, 10) || 30;
    if (priceCents < 100) {
      toast({
        title: "Preço inválido",
        description: "Informe um valor maior que R$ 1,00.",
        type: "error",
      });
      return;
    }

    setSavingService(true);
    try {
      const url = editingService
        ? `/api/tenant/${slug}/services/${editingService.id}`
        : `/api/tenant/${slug}/services`;
      const method = editingService ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: svcName,
          description: svcDesc,
          category: svcCategory,
          priceCents,
          durationMin,
          isCombo: svcCombo,
          featured: svcFeatured,
          active: svcActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Erro ao salvar serviço",
          description: data.error || "Verifique os campos.",
          type: "error",
        });
        setSavingService(false);
        return;
      }

      toast({
        title: editingService ? "Serviço atualizado" : "Serviço adicionado",
        description: `${svcName} já refletido na vitrine pública.`,
      });
      setServiceModalOpen(false);
      setSavingService(false);
      router.refresh();
    } catch {
      toast({ title: "Erro de conexão", type: "error" });
      setSavingService(false);
    }
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    const priceCents = inputToCents(prodPrice);
    const stockQty = Math.max(0, parseInt(prodStock, 10) || 0);
    const commissionPercent = Math.min(
      100,
      Math.max(0, parseInt(prodCommission, 10) || 0)
    );

    if (priceCents < 100) {
      toast({
        title: "Preço inválido",
        description: "Informe um valor maior que R$ 1,00.",
        type: "error",
      });
      return;
    }

    setSavingProduct(true);
    try {
      const url = editingProduct
        ? `/api/tenant/${slug}/products/${editingProduct.id}`
        : `/api/tenant/${slug}/products`;
      const method = editingProduct ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: prodName,
          description: prodDesc,
          priceCents,
          stockQty,
          commissionPercent,
          imageUrl: prodImage,
          active: prodActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Erro ao salvar produto",
          description: data.error || "Verifique os campos.",
          type: "error",
        });
        setSavingProduct(false);
        return;
      }

      toast({
        title: editingProduct ? "Produto atualizado" : "Produto adicionado",
        description: `${prodName} salvo no catálogo da unidade.`,
      });
      setProductModalOpen(false);
      setSavingProduct(false);
      router.refresh();
    } catch {
      toast({ title: "Erro de conexão", type: "error" });
      setSavingProduct(false);
    }
  }

  async function saveBarber(e: React.FormEvent) {
    e.preventDefault();
    const commissionValue =
      barberCommType === "PERCENT"
        ? Math.min(100, Math.max(0, parseInt(barberCommVal, 10) || 0))
        : inputToCents(barberCommVal);

    setSavingBarber(true);
    try {
      const url = editingBarber
        ? `/api/tenant/${slug}/barbers/${editingBarber.id}`
        : `/api/tenant/${slug}/barbers`;
      const method = editingBarber ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: barberName,
          specialty: barberSpecialty,
          bio: barberBio,
          avatarUrl: barberAvatar,
          commissionType: barberCommType,
          commissionValue,
          active: barberActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Não foi possível salvar profissional",
          description: data.error || "Verifique os campos.",
          type: "error",
        });
        setSavingBarber(false);
        return;
      }

      toast({
        title: editingBarber
          ? "Profissional atualizado"
          : "Profissional adicionado",
        description: `${barberName} atualizado na escala da unidade.`,
      });
      setBarberModalOpen(false);
      setSavingBarber(false);
      router.refresh();
    } catch {
      toast({ title: "Erro de conexão", type: "error" });
      setSavingBarber(false);
    }
  }

  async function toggleActive(
    kind: "services" | "products" | "barbers",
    id: string,
    name: string,
    nextActive: boolean
  ) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/tenant/${slug}/${kind}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Erro ao alterar visibilidade",
          description: data.error || "Tente novamente.",
          type: "error",
        });
        setBusyId(null);
        return;
      }
      toast({
        title: nextActive ? `${name} ativado` : `${name} pausado`,
        description: nextActive
          ? "Visível novamente para agendamentos na vitrine."
          : "Ocultado temporariamente da vitrine pública.",
        type: "info",
      });
      setBusyId(null);
      router.refresh();
    } catch {
      toast({ title: "Erro de conexão", type: "error" });
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/tenant/${slug}/${deleteTarget.kind}/${deleteTarget.id}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Não foi possível excluir",
          description: data.error || "Tente novamente.",
          type: "error",
        });
        setDeleting(false);
        return;
      }
      toast({
        title: `${deleteTarget.name} excluído`,
        description: "Registro removido do catálogo.",
        type: "info",
      });
      setDeleteTarget(null);
      setDeleting(false);
      router.refresh();
    } catch {
      toast({ title: "Erro de conexão", type: "error" });
      setDeleting(false);
    }
  }

  const q = search.trim().toLowerCase();
  const filteredServices = services.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q)
  );
  const filteredProducts = products.filter(
    (p) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
  );
  const filteredBarbers = barbers.filter(
    (b) =>
      !q ||
      b.name.toLowerCase().includes(q) ||
      b.specialty.toLowerCase().includes(q)
  );

  const activeBarbersCount = barbers.filter((b) => b.active).length;

  return (
    <div className="animate-fade-in space-y-5">
      {/* Barra de Sub-abas + Busca + Botão Primário Contextual */}
      <div className="flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-soft-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1">
          {[
            {
              id: "services" as const,
              label: `Serviços (${services.length})`,
              icon: Scissors,
            },
            {
              id: "products" as const,
              label: `Produtos (${products.length})`,
              icon: ShoppingBag,
            },
            {
              id: "barbers" as const,
              label: `Equipe (${barbers.length})`,
              icon: Users,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSubTab(item.id);
                  setSearch("");
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-stone-950 text-white shadow-sm"
                    : "text-stone-600 hover:text-stone-950"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                subTab === "services"
                  ? "Buscar serviço..."
                  : subTab === "products"
                  ? "Buscar produto..."
                  : "Buscar profissional..."
              }
              className="h-9 pl-9 text-xs"
            />
          </div>

          {subTab === "services" && (
            <Button type="button" size="sm" onClick={openNewService}>
              <Plus className="h-3.5 w-3.5" />
              Novo serviço
            </Button>
          )}
          {subTab === "products" && (
            <Button type="button" size="sm" onClick={openNewProduct}>
              <Plus className="h-3.5 w-3.5" />
              Novo produto
            </Button>
          )}
          {subTab === "barbers" && (
            <Button type="button" size="sm" onClick={openNewBarber}>
              <Plus className="h-3.5 w-3.5" />
              Novo profissional
            </Button>
          )}
        </div>
      </div>

      {/* ================================================================== */}
      {/* TAB 1: SERVIÇOS                                                    */}
      {/* ================================================================== */}
      {subTab === "services" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Catálogo de Serviços</CardTitle>
              <p className="mt-0.5 text-xs text-stone-500">
                Serviços ativos aparecem imediatamente na vitrine pública de
                agendamento.
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredServices.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-200 p-10 text-center">
                <Scissors className="mx-auto h-6 w-6 text-stone-400" />
                <p className="mt-2 text-sm font-semibold text-stone-900">
                  Nenhum serviço encontrado
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Cadastre cortes, barbas e combos para liberar o agendamento.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={openNewService}
                  className="mt-4"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar primeiro serviço
                </Button>
              </div>
            ) : (
              filteredServices.map((svc) => (
                <div
                  key={svc.id}
                  className={`flex flex-col gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                    svc.active
                      ? "border-stone-200/80 bg-white"
                      : "border-stone-200/60 bg-stone-50/70 opacity-70"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-stone-950">
                        {svc.name}
                      </p>
                      <Badge variant="secondary">{svc.category}</Badge>
                      {svc.isCombo && <Badge variant="warning">Combo</Badge>}
                      {svc.featured && (
                        <Badge variant="info">
                          <Sparkles className="h-3 w-3" />
                          Mais pedido
                        </Badge>
                      )}
                      {!svc.active && <Badge variant="outline">Oculto</Badge>}
                    </div>
                    {svc.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-stone-500">
                        {svc.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-4 text-xs">
                      <span className="font-bold tabular-nums text-stone-950">
                        {formatCurrencyBRL(svc.priceCents)}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums text-stone-500">
                        <Clock className="h-3.5 w-3.5" />
                        {svc.durationMin} min
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-stone-100 pt-3 sm:border-t-0 sm:pt-0">
                    <div className="mr-1 flex items-center gap-2">
                      <span className="text-[11px] font-medium text-stone-500">
                        {svc.active ? "Ativo" : "Pausado"}
                      </span>
                      <Switch
                        checked={svc.active}
                        disabled={busyId === svc.id}
                        onCheckedChange={(v) =>
                          toggleActive("services", svc.id, svc.name, v)
                        }
                        ariaLabel={`Ativar ou pausar ${svc.name}`}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditService(svc)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </Button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: "services",
                          id: svc.id,
                          name: svc.name,
                        })
                      }
                      aria-label={`Excluir ${svc.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* ================================================================== */}
      {/* TAB 2: PRODUTOS                                                    */}
      {/* ================================================================== */}
      {subTab === "products" && (
        <Card>
          <CardHeader>
            <CardTitle>Boutique de Produtos & Estoque</CardTitle>
            <p className="mt-0.5 text-xs text-stone-500">
              Produtos ativos aparecem na aba Produtos da vitrine e como upsell
              em 1 toque no checkout.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-200 p-10 text-center">
                <Package className="mx-auto h-6 w-6 text-stone-400" />
                <p className="mt-2 text-sm font-semibold text-stone-900">
                  Nenhum produto cadastrado
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Adicione pomadas, óleos e kits para aumentar o ticket médio no
                  checkout.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={openNewProduct}
                  className="mt-4"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar primeiro produto
                </Button>
              </div>
            ) : (
              filteredProducts.map((prod) => (
                <div
                  key={prod.id}
                  className={`flex flex-col gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                    prod.active
                      ? "border-stone-200/80 bg-white"
                      : "border-stone-200/60 bg-stone-50/70 opacity-70"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    {prod.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={prod.imageUrl}
                        alt={prod.name}
                        className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-stone-200"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-400">
                        <ShoppingBag className="h-5 w-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-stone-950">
                          {prod.name}
                        </p>
                        <Badge
                          variant={prod.stockQty <= 5 ? "warning" : "secondary"}
                        >
                          {prod.stockQty} un. em estoque
                        </Badge>
                        {!prod.active && <Badge variant="outline">Oculto</Badge>}
                      </div>
                      {prod.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-stone-500">
                          {prod.description}
                        </p>
                      )}
                      <div className="mt-1.5 flex items-center gap-3 text-xs">
                        <span className="font-bold tabular-nums text-stone-950">
                          {formatCurrencyBRL(prod.priceCents)}
                        </span>
                        <span className="text-stone-500">
                          Comissão venda: {prod.commissionPercent}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-stone-100 pt-3 sm:border-t-0 sm:pt-0">
                    <div className="mr-1 flex items-center gap-2">
                      <span className="text-[11px] font-medium text-stone-500">
                        {prod.active ? "Ativo" : "Pausado"}
                      </span>
                      <Switch
                        checked={prod.active}
                        disabled={busyId === prod.id}
                        onCheckedChange={(v) =>
                          toggleActive("products", prod.id, prod.name, v)
                        }
                        ariaLabel={`Ativar ou pausar ${prod.name}`}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditProduct(prod)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </Button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: "products",
                          id: prod.id,
                          name: prod.name,
                        })
                      }
                      aria-label={`Excluir ${prod.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* ================================================================== */}
      {/* TAB 3: EQUIPE (BARBEIROS)                                          */}
      {/* ================================================================== */}
      {subTab === "barbers" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Equipe de Profissionais</CardTitle>
              <p className="mt-0.5 text-xs text-stone-500">
                {activeBarbersCount} ativo(s) de{" "}
                {maxBarbers >= 999 ? "ilimitados" : maxBarbers} no plano{" "}
                {planName}.
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredBarbers.map((barber) => (
              <div
                key={barber.id}
                className={`flex flex-col gap-3 rounded-2xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                  barber.active
                    ? "border-stone-200/80 bg-white"
                    : "border-stone-200/60 bg-stone-50/70 opacity-70"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  {barber.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={barber.avatarUrl}
                      alt={barber.name}
                      className="h-14 w-14 shrink-0 rounded-full object-cover object-top ring-1 ring-stone-200"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-stone-900 text-sm font-semibold text-white">
                      {barber.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-stone-950">
                        {barber.name}
                      </p>
                      <Badge variant="secondary">
                        Comissão:{" "}
                        {barber.commissionType === "PERCENT"
                          ? `${barber.commissionValue}%`
                          : formatCurrencyBRL(barber.commissionValue)}
                      </Badge>
                      {!barber.active && <Badge variant="outline">Inativo</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-stone-600">
                      {barber.specialty}
                    </p>
                    {barber.bio && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-stone-500">
                        {barber.bio}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-stone-100 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="mr-1 flex items-center gap-2">
                    <span className="text-[11px] font-medium text-stone-500">
                      {barber.active ? "Ativo" : "Inativo"}
                    </span>
                    <Switch
                      checked={barber.active}
                      disabled={busyId === barber.id}
                      onCheckedChange={(v) =>
                        toggleActive("barbers", barber.id, barber.name, v)
                      }
                      ariaLabel={`Ativar ou desativar ${barber.name}`}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditBarber(barber)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteTarget({
                        kind: "barbers",
                        id: barber.id,
                        name: barber.name,
                      })
                    }
                    aria-label={`Excluir ${barber.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ================================================================== */}
      {/* MODAL CRIAR / EDITAR SERVIÇO                                       */}
      {/* ================================================================== */}
      <Modal
        open={serviceModalOpen}
        onClose={() => !savingService && setServiceModalOpen(false)}
        title={editingService ? "Editar serviço" : "Novo serviço"}
        description="As alterações entram no ar imediatamente na página de agendamento."
      >
        <form onSubmit={saveService} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-800">
              Nome do serviço *
            </label>
            <Input
              required
              placeholder="Ex: Corte Degradê + Finalização"
              value={svcName}
              onChange={(e) => setSvcName(e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                Categoria *
              </label>
              <Input
                required
                list="service-categories"
                value={svcCategory}
                onChange={(e) => setSvcCategory(e.target.value)}
              />
              <datalist id="service-categories">
                {CATEGORY_SUGGESTIONS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                Preço (R$) *
              </label>
              <Input
                required
                inputMode="decimal"
                placeholder="75,00"
                value={svcPrice}
                onChange={(e) => setSvcPrice(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                Duração (min) *
              </label>
              <Input
                required
                type="number"
                min={10}
                max={360}
                step={5}
                value={svcDuration}
                onChange={(e) => setSvcDuration(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-800">
              Descrição curta
            </label>
            <textarea
              rows={2}
              placeholder="O que está incluso no atendimento (lavagem, toalha quente, pomada...)"
              value={svcDesc}
              onChange={(e) => setSvcDesc(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15"
            />
          </div>

          <div className="space-y-2.5 rounded-xl border border-stone-200/80 bg-stone-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-stone-800">
                Marcar como Combo
              </span>
              <Switch checked={svcCombo} onCheckedChange={setSvcCombo} />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-stone-800">
                Destacar como &quot;Mais pedido&quot;
              </span>
              <Switch checked={svcFeatured} onCheckedChange={setSvcFeatured} />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-stone-800">
                Visível na vitrine pública
              </span>
              <Switch checked={svcActive} onCheckedChange={setSvcActive} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={savingService}
              onClick={() => setServiceModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={savingService}>
              {savingService ? "Salvando..." : "Salvar serviço"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ================================================================== */}
      {/* MODAL CRIAR / EDITAR PRODUTO                                       */}
      {/* ================================================================== */}
      <Modal
        open={productModalOpen}
        onClose={() => !savingProduct && setProductModalOpen(false)}
        title={editingProduct ? "Editar produto" : "Novo produto"}
        description="Disponível na boutique da unidade e na sugestão de checkout."
      >
        <form onSubmit={saveProduct} className="space-y-4">
          <div className="flex items-center gap-4">
            {prodImage ? (
              <div className="relative h-16 w-16 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={prodImage}
                  alt="Preview"
                  className="h-16 w-16 rounded-xl object-cover ring-1 ring-stone-200"
                />
                <button
                  type="button"
                  onClick={() => setProdImage("")}
                  aria-label="Remover foto"
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-stone-900 text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 text-stone-400">
                <ShoppingBag className="h-5 w-5" />
              </div>
            )}
            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50">
                <Upload className="h-3.5 w-3.5" />
                {prodImage ? "Trocar foto do produto" : "Enviar foto do produto"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, setProdImage)}
                  className="hidden"
                />
              </label>
              <p className="mt-1 text-[11px] text-stone-500">
                Formato quadrado recomendado (JPG ou PNG).
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-800">
              Nome do produto *
            </label>
            <Input
              required
              placeholder="Ex: Balm Hidratante para Barba 100ml"
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                Preço (R$) *
              </label>
              <Input
                required
                inputMode="decimal"
                placeholder="55,00"
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                Estoque (un.) *
              </label>
              <Input
                required
                type="number"
                min={0}
                max={9999}
                value={prodStock}
                onChange={(e) => setProdStock(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                Comissão (%)
              </label>
              <Input
                type="number"
                min={0}
                max={100}
                value={prodCommission}
                onChange={(e) => setProdCommission(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-800">
              Descrição curta
            </label>
            <textarea
              rows={2}
              placeholder="Benefícios, fragrância ou modo de uso..."
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/70 p-3.5 text-xs">
            <span className="font-medium text-stone-800">
              Visível na vitrine e upsell
            </span>
            <Switch checked={prodActive} onCheckedChange={setProdActive} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={savingProduct}
              onClick={() => setProductModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={savingProduct}>
              {savingProduct ? "Salvando..." : "Salvar produto"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ================================================================== */}
      {/* MODAL CRIAR / EDITAR PROFISSIONAL                                  */}
      {/* ================================================================== */}
      <Modal
        open={barberModalOpen}
        onClose={() => !savingBarber && setBarberModalOpen(false)}
        title={editingBarber ? "Editar profissional" : "Novo profissional"}
        description="Defina foto, especialidade e regra de comissão do barbeiro."
      >
        <form onSubmit={saveBarber} className="space-y-4">
          <div className="flex items-center gap-4">
            {barberAvatar ? (
              <div className="relative h-16 w-16 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={barberAvatar}
                  alt="Retrato"
                  className="h-16 w-16 rounded-full object-cover object-top ring-1 ring-stone-200"
                />
                <button
                  type="button"
                  onClick={() => setBarberAvatar("")}
                  aria-label="Remover foto"
                  className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-stone-900 text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-dashed border-stone-300 bg-stone-50 text-stone-400">
                <Users className="h-5 w-5" />
              </div>
            )}
            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50">
                <Upload className="h-3.5 w-3.5" />
                {barberAvatar ? "Trocar retrato" : "Enviar foto do barbeiro"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, setBarberAvatar)}
                  className="hidden"
                />
              </label>
              <p className="mt-1 text-[11px] text-stone-500">
                Exibida na escolha do profissional na vitrine.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                Nome *
              </label>
              <Input
                required
                placeholder="Ex: Diego Almeida"
                value={barberName}
                onChange={(e) => setBarberName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                Especialidade *
              </label>
              <Input
                required
                placeholder="Ex: Skin Fade & Navalha"
                value={barberSpecialty}
                onChange={(e) => setBarberSpecialty(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-stone-800">
              Biografia curta
            </label>
            <textarea
              rows={2}
              placeholder="Experiência, estilo de atendimento..."
              value={barberBio}
              onChange={(e) => setBarberBio(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/15"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                Modelo de comissão
              </label>
              <select
                value={barberCommType}
                onChange={(e) => {
                  const next = e.target.value as "PERCENT" | "FIXED";
                  setBarberCommType(next);
                  setBarberCommVal(next === "PERCENT" ? "50" : "35,00");
                }}
                className="h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 outline-none focus:border-stone-900"
              >
                <option value="PERCENT">Percentual (%)</option>
                <option value="FIXED">Valor fixo por atendimento (R$)</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-800">
                {barberCommType === "PERCENT" ? "Percentual (%)" : "Valor fixo (R$)"}
              </label>
              <Input
                required
                inputMode="decimal"
                value={barberCommVal}
                onChange={(e) => setBarberCommVal(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/70 p-3.5 text-xs">
            <span className="font-medium text-stone-800">
              Disponível na agenda online
            </span>
            <Switch checked={barberActive} onCheckedChange={setBarberActive} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={savingBarber}
              onClick={() => setBarberModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={savingBarber}>
              {savingBarber ? "Salvando..." : "Salvar profissional"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ================================================================== */}
      {/* MODAL CONFIRMAR EXCLUSÃO                                           */}
      {/* ================================================================== */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Confirmar exclusão?"
        description="Esta ação remove o registro permanentemente do catálogo."
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs text-stone-700">
              Deseja excluir <strong className="text-stone-950">{deleteTarget.name}</strong>?
              Se preferir apenas ocultar da vitrine mantendo o histórico, use o
              botão de pausa (Switch).
            </p>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={deleting}
                onClick={confirmDelete}
              >
                {deleting ? "Excluindo..." : "Excluir"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
