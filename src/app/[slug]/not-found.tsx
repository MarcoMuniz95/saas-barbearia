import Link from "next/link";
import { Scissors, ArrowLeft } from "lucide-react";

export default function TenantNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0C0B09] px-4 text-center text-stone-100">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-400">
        <Scissors className="h-6 w-6" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Barbearia não encontrada
      </h1>
      <p className="mt-2 max-w-md text-sm text-stone-400">
        Verifique o endereço digitado ou explore as unidades ativas na página
        inicial.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-amber-400 px-5 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar ao início
      </Link>
    </div>
  );
}
