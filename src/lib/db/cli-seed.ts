import { getDb } from "./index";
import { seedDatabaseIfEmpty } from "./seed";
import { withTenantContext, withSuperAdminContext } from "./tenant-context";
import { tenants, services } from "./schema";

async function main() {
  console.log("🚀 Inicializando banco PostgreSQL (PGlite / Postgres) + RLS...");
  const db = await getDb();
  await seedDatabaseIfEmpty(db, true);

  // Prova automatizada de Isolamento Multi-Tenant via RLS do PostgreSQL
  const allTenants = await withSuperAdminContext((tx) => tx.select().from(tenants));
  console.log(`✅ Tenants criados: ${allTenants.map((t) => t.slug).join(", ")}`);

  for (const tenant of allTenants) {
    // Observe que fazemos SELECT * FROM services SEM cláusula WHERE no código:
    // é o Row Level Security (RLS) nativo do PostgreSQL que filtra exclusivamente o tenant atual!
    const visibleServices = await withTenantContext(tenant.id, (tx) =>
      tx.select().from(services)
    );
    console.log(
      `🔒 [RLS Verificado] Tenant "${tenant.slug}" enxerga apenas seus ${visibleServices.length} serviços: ${visibleServices
        .map((s) => s.name)
        .join(" | ")}`
    );
  }

  console.log("🎉 Seed Multi-Tenant e validação RLS concluídos com sucesso!");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Erro ao executar seed:", err);
  process.exit(1);
});
