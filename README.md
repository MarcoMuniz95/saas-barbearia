# barberGESTOR — SaaS Multi-Tenant & White-Label para Barbearias

Plataforma SaaS B2B completa e 100% customizável para barbearias, projetada para venda de assinaturas recorrentes com isolamento estrito por tenant (**PostgreSQL Row Level Security**) e motor **White-Label em tempo real**.

## Principais Recursos

- **Multi-Tenancy com PostgreSQL RLS:** Todas as tabelas de negócio possuem `tenant_id` obrigatório e políticas nativas `ENABLE / FORCE ROW LEVEL SECURITY` executadas sob role `app_tenant_role` (`NOBYPASSRLS`).
- **4 Níveis de Permissão (RBAC):**
  1. **Super Admin (`/super-admin`):** MRR, gestão de barbearias, planos e feature flags.
  2. **Admin da Barbearia (`/[slug]/admin`):** Gestão da unidade e Estúdio White-Label.
  3. **Portal do Barbeiro (`/[slug]/barbeiro`):** Agenda individual restrita e extrato de comissões.
  4. **Cliente Final (`/[slug]` e `/[slug]/minha-conta`):** Agendamento mobile-first em 4 passos, Clube de Assinatura e Cartão Fidelidade Digital gamificado.
- **Estúdio White-Label com Split-Screen Live Preview (`/[slug]/admin/personalizacao`):** Cores dinâmicas via CSS Variables, modo Claro/Escuro, presets tipográficos, logo, favicon, banner, horários por dia e regras operacionais.
- **Alavancas de Alta Performance no Agendamento:**
  - Cálculo real de disponibilidade em `America/Sao_Paulo` com trava transacional anti-conflito.
  - **Horário VIP** (precificação dinâmica em horários de pico).
  - **Upsell de Produtos em 1 Toque** no checkout.
  - **Desconto Inteligente no Pix Online** e política transparente de **Proteção Antifalta**.

## Stack Tecnológica

- **Frontend & Backend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **ORM & Banco de Dados:** Drizzle ORM + PostgreSQL (`@electric-sql/pglite` embarcado em desenvolvimento local e PostgreSQL / Supabase em produção via `DATABASE_URL`)
- **Autenticação & Validação:** JWT HS256 (WebCrypto Edge-native) + Zod

## Como Rodar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Copiar variáveis de ambiente
cp .env.example .env.local

# 3. Popular banco local com 2 barbearias demo + 4 perfis RBAC
npm run db:seed

# 4. Iniciar servidor de desenvolvimento
npm run dev
```

### Barbearias Demo Criadas pelo Seed
- **`/barbearia-vintage`** (*Barbearia Vintage 1920* — Tema Escuro/Dourado, Plano Premium)
- **`/corte-urbano`** (*Corte Urbano Studio* — Tema Claro/Minimalista, Plano Pro)
- **Login Rápido Demo (`/login`):** Senha padrão `demo123` ou alternância em 1 clique entre os 4 perfis.
