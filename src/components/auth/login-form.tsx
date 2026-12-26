"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Lock, Mail } from "lucide-react";

export function LoginForm({
  defaultEmail = "",
  nextPath = "",
}: {
  defaultEmail?: string;
  nextPath?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState(defaultEmail);
  const [password, setPassword] = React.useState("demo123");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, next: nextPath }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível entrar.");
        setLoading(false);
        return;
      }
      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Falha de conexão com o servidor.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-medium text-red-300">
          {error}
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-300">
          E-mail de acesso
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            type="email"
            required
            placeholder="seu@email.com.br"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border-white/15 bg-slate-900 pl-9 text-white placeholder:text-slate-500 focus-visible:ring-amber-400"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-300">
          Senha
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border-white/15 bg-slate-900 pl-9 text-white placeholder:text-slate-500 focus-visible:ring-amber-400"
          />
        </div>
        <p className="mt-1 text-[11px] text-slate-400">
          Senha padrão de todas as contas demo: <code className="text-amber-300">demo123</code>
        </p>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
      >
        {loading ? "Autenticando..." : "Entrar na Plataforma"}
      </Button>
    </form>
  );
}
