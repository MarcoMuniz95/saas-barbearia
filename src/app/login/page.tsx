import Link from "next/link";
import { Scissors, AlertTriangle, ArrowLeft } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { DemoAccessModal } from "@/components/auth/demo-access-drawer";

const ERROR_MESSAGES: Record<string, string> = {
  super_admin_required:
    "Esta área é exclusiva para administradores globais da plataforma.",
  acesso_restrito_super_admin:
    "Esta área é exclusiva para administradores globais da plataforma.",
  cross_tenant_denied:
    "Sua conta pertence a outra barbearia. Entre com o acesso desta unidade.",
  isolamento_tenant_bloqueado:
    "Sua conta pertence a outra barbearia. Entre com o acesso desta unidade.",
  barber_access_denied:
    "Acesso restrito aos profissionais vinculados a esta barbearia.",
  isolamento_barbeiro_bloqueado:
    "Acesso restrito aos profissionais vinculados a esta barbearia.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; slug?: string; next?: string }>;
}) {
  const params = await searchParams;
  const safeNext =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "";
  const errorMessage = params.error
    ? ERROR_MESSAGES[params.error] || "Faça login com uma conta autorizada."
    : null;

  return (
    <div className="grid min-h-screen bg-[#FAF9F6] text-stone-950 lg:grid-cols-12">
      {/* Esquerda: Fotografia Editorial */}
      <div className="relative hidden overflow-hidden bg-stone-950 lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/login-editorial.jpg"
          alt="Atendimento de precisão na barbearia"
          className="absolute inset-0 h-full w-full object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/35 to-stone-950/60" />

        <div className="relative z-10 p-10">
          <Link href="/" className="inline-flex items-center gap-2.5 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-stone-950">
              <Scissors className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              barber<span className="text-amber-400">GESTOR</span>
            </span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md p-10 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
            Hospitalidade & Gestão
          </p>
          <h2 className="mt-3 font-heading text-3xl font-semibold leading-snug tracking-tight">
            Cada detalhe da sua barbearia, do agendamento ao fechamento do
            caixa.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-stone-300">
            Agenda visual por barbeiro, comissões transparentes e vitrine
            exclusiva com a identidade da sua marca.
          </p>
        </div>
      </div>

      {/* Direita: Formulário Focado */}
      <div className="flex flex-col justify-between px-4 py-8 sm:px-8 lg:col-span-6 lg:px-16">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-500 transition hover:text-stone-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao início
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 lg:hidden"
          >
            <Scissors className="h-4 w-4 text-amber-600" />
            <span className="text-sm font-bold">
              barber<span className="text-amber-600">GESTOR</span>
            </span>
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-sm py-10">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-950 sm:text-3xl">
            Entrar na sua conta
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-500">
            Acesse o painel da sua barbearia, portal do barbeiro ou gestão da
            rede.
          </p>

          {errorMessage && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Acesso restrito</p>
                <p className="mt-0.5 text-amber-900/90">{errorMessage}</p>
              </div>
            </div>
          )}

          <div className="mt-6">
            <LoginForm
              nextPath={safeNext}
              defaultEmail={
                params.slug === "corte-urbano"
                  ? "dono@corteurbano.com.br"
                  : "dono@barbeariavintage.com.br"
              }
            />
          </div>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-stone-200" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase">
              <span className="bg-[#FAF9F6] px-2.5 text-stone-400">
                Ambiente de teste
              </span>
            </div>
          </div>

          <DemoAccessModal safeNext={safeNext} />
        </div>

        <p className="text-center text-[11px] text-stone-400">
          Precisa agendar um corte? Acesse diretamente o link da sua barbearia.
        </p>
      </div>
    </div>
  );
}
