import { notFound } from "next/navigation";
import { requireTenantAdmin } from "@/lib/auth/guards";
import {
  getTenantBySlug,
  getTenantStorefrontData,
} from "@/lib/tenants/queries";
import { AdminShell } from "@/components/admin/admin-nav";
import { PersonalizationStudio } from "@/components/white-label/personalization-studio";

export const dynamic = "force-dynamic";

export default async function TenantPersonalizationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await requireTenantAdmin(slug);

  const resolved = await getTenantBySlug(slug);
  if (!resolved || !resolved.settings) notFound();

  const { tenant, plan, settings } = resolved;
  const storefront = await getTenantStorefrontData(tenant.id);

  const sampleServices =
    storefront.services.length > 0
      ? storefront.services.slice(0, 2).map((s) => ({
          name: s.name,
          priceCents: s.priceCents,
          durationMin: s.durationMin,
          isCombo: s.isCombo,
        }))
      : [
          {
            name: "Corte Executivo",
            priceCents: 7500,
            durationMin: 45,
            isCombo: false,
          },
        ];

  return (
    <AdminShell
      slug={tenant.slug}
      tenantName={tenant.name}
      planName={plan.name}
      managerName={session.name}
      primaryColor={settings.primaryColor}
      themeMode={settings.themeMode}
      activeTab="personalizacao"
    >
      <PersonalizationStudio
        slug={tenant.slug}
        planAllowsClub={plan.features.subscriptionClub}
        sampleServices={sampleServices}
        initial={{
          tenantName: tenant.name,
          logoUrl: settings.logoUrl,
          faviconUrl: settings.faviconUrl,
          bannerUrl: settings.bannerUrl,
          themeMode: settings.themeMode,
          primaryColor: settings.primaryColor,
          secondaryColor: settings.secondaryColor,
          bgColor: settings.bgColor,
          surfaceColor: settings.surfaceColor,
          textColor: settings.textColor,
          fontPreset: settings.fontPreset,
          slogan: settings.slogan,
          address: settings.address,
          googleMapsUrl: settings.googleMapsUrl,
          whatsapp: settings.whatsapp,
          instagram: settings.instagram,
          openingHours: settings.openingHours,
          slotIntervalMin: settings.slotIntervalMin,
          minAdvanceHours: settings.minAdvanceHours,
          cancelPolicyHours: settings.cancelPolicyHours,
          requireFullRegistration: settings.requireFullRegistration,
          requireDeposit: settings.requireDeposit,
          depositPercent: settings.depositPercent,
          onlineDiscountPercent: settings.onlineDiscountPercent,
          noShowRetentionPercent: settings.noShowRetentionPercent,
          vipSlotEnabled: settings.vipSlotEnabled,
          vipSlotMarkupPercent: settings.vipSlotMarkupPercent,
          upsellEnabled: settings.upsellEnabled,
          showSubscriptionClub: settings.showSubscriptionClub,
          showProducts: settings.showProducts,
          showLoyaltyCard: settings.showLoyaltyCard,
        }}
      />
    </AdminShell>
  );
}
