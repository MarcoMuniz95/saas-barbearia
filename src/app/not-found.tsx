import Link from "next/link";
import { Scissors, ArrowLeft } from "lucide-react";

export default function RootNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9F6] px-4 text-center text-stone-950">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-stone-950 text-amber-400">
        <Scissors className="h-6 w-6" />
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Página não encontrada
      </h1>
      <p className="mt-2 max-w-md text-sm text-stone-500">
        O endereço que você acessou não existe ou foi movido.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-stone-950 px-5 text-xs font-semibold text-white transition hover:bg-stone-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Ir para a página inicial
      </Link>
    </div>
  );
}
