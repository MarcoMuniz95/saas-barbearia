import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export interface SaasPlanFeatures {
  financialModule: boolean;
  subscriptionClub: boolean;
  loyaltyCard: boolean;
  productsSales: boolean;
  customDomain: boolean;
  hideSaasBranding: boolean;
  whatsappReminders: boolean;
}

export interface DaySchedule {
  enabled: boolean;
  open: string;
  close: string;
  breakStart?: string;
  breakEnd?: string;
}

export type WeeklySchedule = Record<string, DaySchedule>;

export type UserRole = "SUPER_ADMIN" | "TENANT_ADMIN" | "BARBER" | "CLIENT";
export type TenantStatus = "TRIAL" | "ACTIVE" | "SUSPENDED";
export type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "NO_SHOW"
  | "CANCELED";
export type PaymentMethod = "PIX" | "CARD" | "CASH" | "SUBSCRIPTION";
export type FontPreset = "vintage" | "modern" | "minimal";

// ============================================================================
// 1. TABELAS GLOBAIS DO SAAS
// ============================================================================

export const saasPlans = pgTable("saas_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(), // STARTER | PRO | PREMIUM
  name: text("name").notNull(),
  description: text("description").notNull(),
  priceCents: integer("price_cents").notNull(),
  maxBarbers: integer("max_barbers").notNull(),
  features: jsonb("features").$type<SaasPlanFeatures>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const tenants = pgTable("tenants", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  customDomain: text("custom_domain").unique(),
  name: text("name").notNull(),
  documentCpfCnpj: text("document_cpf_cnpj").notNull(),
  ownerEmail: text("owner_email").notNull(),
  status: text("status").$type<TenantStatus>().notNull().default("ACTIVE"),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  saasPlanId: uuid("saas_plan_id")
    .notNull()
    .references(() => saasPlans.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const saasInvoices = pgTable("saas_invoices", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  amountCents: integer("amount_cents").notNull(),
  status: text("status").notNull().default("PAID"), // PAID | PENDING | OVERDUE
  gateway: text("gateway").notNull().default("asaas"),
  externalId: text("external_id"),
  dueDate: timestamp("due_date", { withTimezone: true }).notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ============================================================================
// 2. TABELAS ISOLADAS POR TENANT (RLS ATIVO + tenant_id OBRIGATÓRIO)
// ============================================================================

export const tenantSettings = pgTable("tenant_settings", {
  tenantId: uuid("tenant_id")
    .primaryKey()
    .references(() => tenants.id, { onDelete: "cascade" }),
  logoUrl: text("logo_url").notNull().default(""),
  faviconUrl: text("favicon_url").notNull().default(""),
  bannerUrl: text("banner_url").notNull().default(""),
  themeMode: text("theme_mode").$type<"dark" | "light">().notNull().default("dark"),
  primaryColor: text("primary_color").notNull().default("#D4AF37"),
  secondaryColor: text("secondary_color").notNull().default("#B45309"),
  bgColor: text("bg_color").notNull().default("#0C0B09"),
  surfaceColor: text("surface_color").notNull().default("#171512"),
  textColor: text("text_color").notNull().default("#FAFAF9"),
  fontPreset: text("font_preset").$type<FontPreset>().notNull().default("vintage"),
  slogan: text("slogan").notNull().default(""),
  address: text("address").notNull().default(""),
  googleMapsUrl: text("google_maps_url").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  instagram: text("instagram").notNull().default(""),
  openingHours: jsonb("opening_hours").$type<WeeklySchedule>().notNull(),
  slotIntervalMin: integer("slot_interval_min").notNull().default(30),
  minAdvanceHours: integer("min_advance_hours").notNull().default(1),
  cancelPolicyHours: integer("cancel_policy_hours").notNull().default(2),
  requireFullRegistration: boolean("require_full_registration").notNull().default(false),
  requireDeposit: boolean("require_deposit").notNull().default(false),
  depositPercent: integer("deposit_percent").notNull().default(0),
  showSubscriptionClub: boolean("show_subscription_club").notNull().default(true),
  showProducts: boolean("show_products").notNull().default(true),
  showLoyaltyCard: boolean("show_loyalty_card").notNull().default(true),
  onlineDiscountPercent: integer("online_discount_percent").notNull().default(5),
  noShowRetentionPercent: integer("no_show_retention_percent").notNull().default(30),
  vipSlotEnabled: boolean("vip_slot_enabled").notNull().default(false),
  vipSlotMarkupPercent: integer("vip_slot_markup_percent").notNull().default(20),
  upsellEnabled: boolean("upsell_enabled").notNull().default(true),
  whatsappAutoReminders: boolean("whatsapp_auto_reminders").notNull().default(true),
  whatsappPostReview: boolean("whatsapp_post_review").notNull().default(true),
  whatsappWeeklyDigest: boolean("whatsapp_weekly_digest").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "cascade" }),
  role: text("role").$type<UserRole>().notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  whatsapp: text("whatsapp").notNull().default(""),
  cpf: text("cpf").notNull().default(""),
  passwordHash: text("password_hash").notNull(),
  avatarUrl: text("avatar_url").notNull().default(""),
  active: boolean("active").notNull().default(true),
  lastVisitAt: timestamp("last_visit_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const barbers = pgTable("barbers", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  specialty: text("specialty").notNull().default("Barbeiro Especialista"),
  bio: text("bio").notNull().default(""),
  avatarUrl: text("avatar_url").notNull().default(""),
  commissionType: text("commission_type")
    .$type<"PERCENT" | "FIXED">()
    .notNull()
    .default("PERCENT"),
  commissionValue: integer("commission_value").notNull().default(50),
  workingHours: jsonb("working_hours").$type<WeeklySchedule>().notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const services = pgTable("services", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  category: text("category").notNull().default("Cabelo"),
  priceCents: integer("price_cents").notNull(),
  durationMin: integer("duration_min").notNull(),
  isCombo: boolean("is_combo").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull(),
  stockQty: integer("stock_qty").notNull().default(10),
  commissionPercent: integer("commission_percent").notNull().default(10),
  imageUrl: text("image_url").notNull().default(""),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const scheduleBlocks = pgTable("schedule_blocks", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  barberId: uuid("barber_id")
    .notNull()
    .references(() => barbers.id, { onDelete: "cascade" }),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  reason: text("reason").notNull(),
  blockType: text("block_type")
    .$type<"LUNCH" | "DAY_OFF" | "CUSTOM">()
    .notNull()
    .default("CUSTOM"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const appointments = pgTable("appointments", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: uuid("client_id").references(() => users.id, { onDelete: "set null" }),
  clientName: text("client_name").notNull(),
  clientWhatsapp: text("client_whatsapp").notNull(),
  barberId: uuid("barber_id")
    .notNull()
    .references(() => barbers.id, { onDelete: "cascade" }),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  totalDurationMin: integer("total_duration_min").notNull(),
  totalPriceCents: integer("total_price_cents").notNull(),
  status: text("status").$type<AppointmentStatus>().notNull().default("CONFIRMED"),
  paymentMethod: text("payment_method").$type<PaymentMethod>(),
  isVipSlot: boolean("is_vip_slot").notNull().default(false),
  discountCents: integer("discount_cents").notNull().default(0),
  prepaidStatus: text("prepaid_status")
    .$type<"NONE" | "PIX_ONLINE_PAID" | "DEPOSIT_PAID">()
    .notNull()
    .default("NONE"),
  originType: text("origin_type")
    .$type<"ONLINE" | "WALK_IN" | "SUBSCRIPTION">()
    .notNull()
    .default("ONLINE"),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const appointmentItems = pgTable("appointment_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  appointmentId: uuid("appointment_id")
    .notNull()
    .references(() => appointments.id, { onDelete: "cascade" }),
  itemType: text("item_type").$type<"SERVICE" | "PRODUCT">().notNull(),
  referenceId: uuid("reference_id"),
  nameSnapshot: text("name_snapshot").notNull(),
  priceCents: integer("price_cents").notNull(),
  durationMin: integer("duration_min").notNull().default(0),
  quantity: integer("quantity").notNull().default(1),
});

export const financialTransactions = pgTable("financial_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  appointmentId: uuid("appointment_id").references(() => appointments.id, {
    onDelete: "set null",
  }),
  type: text("type").$type<"INCOME" | "EXPENSE">().notNull(),
  category: text("category").notNull().default("Atendimento"),
  paymentMethod: text("payment_method").$type<PaymentMethod>().notNull(),
  amountCents: integer("amount_cents").notNull(),
  description: text("description").notNull(),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
});

export const commissions = pgTable("commissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  barberId: uuid("barber_id")
    .notNull()
    .references(() => barbers.id, { onDelete: "cascade" }),
  appointmentId: uuid("appointment_id")
    .notNull()
    .references(() => appointments.id, { onDelete: "cascade" }),
  grossAmountCents: integer("gross_amount_cents").notNull(),
  commissionAmountCents: integer("commission_amount_cents").notNull(),
  ruleSnapshot: text("rule_snapshot").notNull(),
  status: text("status").$type<"PENDING" | "PAID">().notNull().default("PENDING"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const clubPlans = pgTable("club_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull(),
  priceCents: integer("price_cents").notNull(),
  monthlyLimit: integer("monthly_limit"), // null = ilimitado
  benefits: jsonb("benefits").$type<string[]>().notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const clubSubscriptions = pgTable("club_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: uuid("client_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  clubPlanId: uuid("club_plan_id")
    .notNull()
    .references(() => clubPlans.id, { onDelete: "cascade" }),
  status: text("status").$type<"ACTIVE" | "PAUSED" | "CANCELED">().notNull().default("ACTIVE"),
  cutsUsedMonth: integer("cuts_used_month").notNull().default(0),
  renewsAt: timestamp("renews_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const loyaltyCards = pgTable("loyalty_cards", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: uuid("client_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  stampsEarned: integer("stamps_earned").notNull().default(0),
  stampsRequired: integer("stamps_required").notNull().default(10),
  rewardsClaimed: integer("rewards_claimed").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
