import path from "node:path";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import * as schema from "./schema";
import { SCHEMA_AND_RLS_SQL } from "./ddl";
import { seedDatabaseIfEmpty } from "./seed";

export type AppDatabase = PgDatabase<PgQueryResultHKT, typeof schema>;

declare global {
  // eslint-disable-next-line no-var
  var __barberSaasDb: AppDatabase | undefined;
  // eslint-disable-next-line no-var
  var __barberSaasPglite: PGlite | undefined;
  // eslint-disable-next-line no-var
  var __barberSaasInitPromise: Promise<AppDatabase> | undefined;
}

function createConnection(): { db: AppDatabase; pglite?: PGlite; pool?: Pool } {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    const pool = new Pool({ connectionString: databaseUrl });
    const db = drizzlePg(pool, { schema }) as unknown as AppDatabase;
    return { db, pool };
  }

  const dataDir = path.resolve(
    process.cwd(),
    process.env.PGLITE_DATA_DIR || "./.data/pgdata"
  );
  fs.mkdirSync(path.dirname(dataDir), { recursive: true });

  const pglite = globalThis.__barberSaasPglite ?? new PGlite(dataDir);
  globalThis.__barberSaasPglite = pglite;
  const db = drizzlePglite(pglite, { schema }) as unknown as AppDatabase;
  return { db, pglite };
}

export async function getDb(): Promise<AppDatabase> {
  if (globalThis.__barberSaasDb) {
    return globalThis.__barberSaasDb;
  }

  if (!globalThis.__barberSaasInitPromise) {
    globalThis.__barberSaasInitPromise = (async () => {
      const conn = createConnection();
      if (conn.pglite) {
        await conn.pglite.waitReady;
        await conn.pglite.exec(SCHEMA_AND_RLS_SQL);
      } else if (conn.pool) {
        await conn.pool.query(SCHEMA_AND_RLS_SQL);
      }

      await seedDatabaseIfEmpty(conn.db);
      globalThis.__barberSaasDb = conn.db;
      return conn.db;
    })();
  }

  return globalThis.__barberSaasInitPromise;
}
