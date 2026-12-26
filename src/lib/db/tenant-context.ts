import { sql, type ExtractTablesWithRelations } from "drizzle-orm";
import type { PgQueryResultHKT, PgTransaction } from "drizzle-orm/pg-core";
import type * as schema from "./schema";
import { getDb } from "./index";

export type DbTransaction = PgTransaction<
  PgQueryResultHKT,
  typeof schema,
  ExtractTablesWithRelations<typeof schema>
>;

declare global {
  // eslint-disable-next-line no-var
  var __barberSaasTxQueue: Promise<unknown> | undefined;
}

/**
 * Em desenvolvimento local com PGlite (conexão única embarcada), serializa transações
 * concorrentes (ex: Layout + Page SSR simultâneos) evitando colisão de BEGIN/COMMIT
 * ou vazamento de SET LOCAL ROLE entre requisições paralelas.
 * Em produção com Pool PostgreSQL/Supabase, usa concorrência total do pool.
 */
async function runSerializedIfLocal<T>(fn: () => Promise<T>): Promise<T> {
  if (process.env.DATABASE_URL?.trim()) {
    return fn();
  }

  const previous = globalThis.__barberSaasTxQueue ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalThis.__barberSaasTxQueue = previous.then(() => gate, () => gate);

  await previous.catch(() => undefined);
  try {
    return await fn();
  } finally {
    release();
  }
}

/**
 * Executa operações de banco estritamente isoladas dentro do contexto de um Tenant.
 * Ativa o role `app_tenant_role` (NOBYPASSRLS) e injeta `app.current_tenant_id` na transação,
 * garantindo que o Row Level Security (RLS) do PostgreSQL bloqueie qualquer acesso cruzado.
 */
export async function withTenantContext<T>(
  tenantId: string,
  callback: (tx: DbTransaction) => Promise<T>
): Promise<T> {
  if (!tenantId) {
    throw new Error("Isolamento Multi-Tenant: tenantId é obrigatório.");
  }

  const db = await getDb();
  return runSerializedIfLocal(() =>
    db.transaction(async (tx) => {
      await tx.execute(sql`SET LOCAL ROLE app_tenant_role`);
      await tx.execute(
        sql`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`
      );
      await tx.execute(
        sql`SELECT set_config('app.is_super_admin', 'false', true)`
      );
      try {
        return await callback(tx);
      } finally {
        await tx.execute(sql`RESET ROLE`);
      }
    })
  );
}

/**
 * Executa operações globais auditadas (Painel Super Admin / Lookup inicial de Tenant e Login).
 */
export async function withSuperAdminContext<T>(
  callback: (tx: DbTransaction) => Promise<T>
): Promise<T> {
  const db = await getDb();
  return runSerializedIfLocal(() =>
    db.transaction(async (tx) => {
      await tx.execute(sql`RESET ROLE`);
      await tx.execute(
        sql`SELECT set_config('app.is_super_admin', 'true', true)`
      );
      return callback(tx);
    })
  );
}
