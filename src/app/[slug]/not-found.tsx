import Link from "next/link";
import { Scissors } from "lucide-react";

export default function TenantNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-center text-white">
      <Scissors className="h-10 w-10 text-amber-400" />
      <h1 className="mt-4 text-2xl font-bold">Barbearia não encontrada</h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        Verifique o endereço digitado ou escolha uma das unidades ativas na página
        inicial.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
      >
        Ir para a Página Inicial
      </Link>
    </div>
  );
}
