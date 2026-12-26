/**
 * DDL PostgreSQL + Políticas Reais de Row Level Security (RLS)
 * Compatível com PostgreSQL / Supabase em produção e PGlite localmente.
 */

export const SCHEMA_AND_RLS_SQL = `
CREATE TABLE IF NOT EXISTS saas_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  max_barbers INTEGER NOT NULL,
  features JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  custom_domain TEXT UNIQUE,
  name TEXT NOT NULL,
  document_cpf_cnpj TEXT NOT NULL,
  owner_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  trial_ends_at TIMESTAMPTZ,
  saas_plan_id UUID NOT NULL REFERENCES saas_plans(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saas_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'PAID',
  gateway TEXT NOT NULL DEFAULT 'asaas',
  external_id TEXT,
  due_date TIMESTAMPTZ NOT NULL,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenant_settings (
  tenant_id UUID PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  logo_url TEXT NOT NULL DEFAULT '',
  favicon_url TEXT NOT NULL DEFAULT '',
  banner_url TEXT NOT NULL DEFAULT '',
  theme_mode TEXT NOT NULL DEFAULT 'dark',
  primary_color TEXT NOT NULL DEFAULT '#D4AF37',
  secondary_color TEXT NOT NULL DEFAULT '#B45309',
  bg_color TEXT NOT NULL DEFAULT '#0C0B09',
  surface_color TEXT NOT NULL DEFAULT '#171512',
  text_color TEXT NOT NULL DEFAULT '#FAFAF9',
  font_preset TEXT NOT NULL DEFAULT 'vintage',
  slogan TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  google_maps_url TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  instagram TEXT NOT NULL DEFAULT '',
  opening_hours JSONB NOT NULL,
  slot_interval_min INTEGER NOT NULL DEFAULT 30,
  min_advance_hours INTEGER NOT NULL DEFAULT 1,
  cancel_policy_hours INTEGER NOT NULL DEFAULT 2,
  require_full_registration BOOLEAN NOT NULL DEFAULT FALSE,
  require_deposit BOOLEAN NOT NULL DEFAULT FALSE,
  deposit_percent INTEGER NOT NULL DEFAULT 0,
  show_subscription_club BOOLEAN NOT NULL DEFAULT TRUE,
  show_products BOOLEAN NOT NULL DEFAULT TRUE,
  show_loyalty_card BOOLEAN NOT NULL DEFAULT TRUE,
  online_discount_percent INTEGER NOT NULL DEFAULT 5,
  no_show_retention_percent INTEGER NOT NULL DEFAULT 30,
  vip_slot_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  vip_slot_markup_percent INTEGER NOT NULL DEFAULT 20,
  upsell_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  whatsapp_auto_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  whatsapp_post_review BOOLEAN NOT NULL DEFAULT TRUE,
  whatsapp_weekly_digest BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS online_discount_percent INTEGER NOT NULL DEFAULT 5;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS no_show_retention_percent INTEGER NOT NULL DEFAULT 30;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS vip_slot_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS vip_slot_markup_percent INTEGER NOT NULL DEFAULT 20;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS upsell_enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS whatsapp_auto_reminders BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS whatsapp_post_review BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE tenant_settings ADD COLUMN IF NOT EXISTS whatsapp_weekly_digest BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp TEXT NOT NULL DEFAULT '',
  cpf TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  avatar_url TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  last_visit_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS barbers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  specialty TEXT NOT NULL DEFAULT 'Barbeiro Especialista',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  commission_type TEXT NOT NULL DEFAULT 'PERCENT',
  commission_value INTEGER NOT NULL DEFAULT 50,
  working_hours JSONB NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Cabelo',
  price_cents INTEGER NOT NULL,
  duration_min INTEGER NOT NULL,
  is_combo BOOLEAN NOT NULL DEFAULT FALSE,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 10,
  commission_percent INTEGER NOT NULL DEFAULT 10,
  image_url TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS schedule_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  reason TEXT NOT NULL,
  block_type TEXT NOT NULL DEFAULT 'CUSTOM',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  client_id UUID REFERENCES users(id) ON DELETE SET NULL,
  client_name TEXT NOT NULL,
  client_whatsapp TEXT NOT NULL,
  barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  total_duration_min INTEGER NOT NULL,
  total_price_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'CONFIRMED',
  payment_method TEXT,
  is_vip_slot BOOLEAN NOT NULL DEFAULT FALSE,
  discount_cents INTEGER NOT NULL DEFAULT 0,
  prepaid_status TEXT NOT NULL DEFAULT 'NONE',
  origin_type TEXT NOT NULL DEFAULT 'ONLINE',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS is_vip_slot BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS discount_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS prepaid_status TEXT NOT NULL DEFAULT 'NONE';
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS origin_type TEXT NOT NULL DEFAULT 'ONLINE';

CREATE TABLE IF NOT EXISTS appointment_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL,
  reference_id UUID,
  name_snapshot TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS financial_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Atendimento',
  payment_method TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  description TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
  appointment_id UUID NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  gross_amount_cents INTEGER NOT NULL,
  commission_amount_cents INTEGER NOT NULL,
  rule_snapshot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS club_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  monthly_limit INTEGER,
  benefits JSONB NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS club_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  club_plan_id UUID NOT NULL REFERENCES club_plans(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  cuts_used_month INTEGER NOT NULL DEFAULT 0,
  renews_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loyalty_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stamps_earned INTEGER NOT NULL DEFAULT 0,
  stamps_required INTEGER NOT NULL DEFAULT 10,
  rewards_claimed INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices compostos para performance Multi-Tenant
CREATE INDEX IF NOT EXISTS idx_users_tenant_email ON users(tenant_id, email);
CREATE INDEX IF NOT EXISTS idx_barbers_tenant ON barbers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_services_tenant ON services(tenant_id);
CREATE INDEX IF NOT EXISTS idx_appointments_tenant_start ON appointments(tenant_id, barber_id, start_at);
CREATE INDEX IF NOT EXISTS idx_financial_tenant_date ON financial_transactions(tenant_id, occurred_at);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) ESTRITO EM TODAS AS TABELAS DE NEGÓCIO
-- ============================================================================
DO $$
DECLARE
  tbl TEXT;
  tenant_tables TEXT[] := ARRAY[
    'tenant_settings',
    'barbers',
    'services',
    'products',
    'schedule_blocks',
    'appointments',
    'appointment_items',
    'financial_transactions',
    'commissions',
    'club_plans',
    'club_subscriptions',
    'loyalty_cards'
  ];
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app_tenant_role') THEN
    CREATE ROLE app_tenant_role NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;

  GRANT USAGE ON SCHEMA public TO app_tenant_role;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_tenant_role;

  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON %I;', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_policy ON %I FOR ALL USING (
        current_setting(''app.is_super_admin'', true) = ''true''
        OR tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid
      ) WITH CHECK (
        current_setting(''app.is_super_admin'', true) = ''true''
        OR tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), '''')::uuid
      );',
      tbl
    );
  END LOOP;

  -- Users possui SUPER_ADMIN (tenant_id IS NULL) + usuários de tenants
  ALTER TABLE users ENABLE ROW LEVEL SECURITY;
  ALTER TABLE users FORCE ROW LEVEL SECURITY;
  DROP POLICY IF EXISTS users_tenant_isolation_policy ON users;
  CREATE POLICY users_tenant_isolation_policy ON users FOR ALL
    USING (
      current_setting('app.is_super_admin', true) = 'true'
      OR (tenant_id IS NOT NULL AND tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    )
    WITH CHECK (
      current_setting('app.is_super_admin', true) = 'true'
      OR (tenant_id IS NOT NULL AND tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    );
END $$;
`;
