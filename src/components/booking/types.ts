import type { WeeklySchedule } from "@/lib/db/schema";

export interface WizardService {
  id: string;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  durationMin: number;
  isCombo: boolean;
  featured: boolean;
}

export interface WizardBarber {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  avatarUrl: string;
  nextSlotLabel?: string;
}

export interface WizardProduct {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string;
}

export interface WizardClubPlan {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  monthlyLimit: number | null;
  benefits: string[];
}

export interface WizardSettings {
  slotIntervalMin: number;
  cancelPolicyHours: number;
  requireFullRegistration: boolean;
  requireDeposit: boolean;
  depositPercent: number;
  onlineDiscountPercent: number;
  noShowRetentionPercent: number;
  vipSlotEnabled: boolean;
  vipSlotMarkupPercent: number;
  upsellEnabled: boolean;
  showProducts: boolean;
  showSubscriptionClub: boolean;
  showLoyaltyCard: boolean;
  openingHours: WeeklySchedule;
  address: string;
  googleMapsUrl: string;
  whatsapp: string;
  instagram: string;
}

export interface ConfirmedBooking {
  id: string;
  code: string;
  barberName: string;
  serviceNames: string[];
  productNames: string[];
  startAt: string;
  totalDurationMin: number;
  vipAddonCents: number;
  discountCents: number;
  finalPriceCents: number;
  clientWhatsapp: string;
  googleCalendarUrl: string;
  whatsappConfirmUrl: string;
  payMode?: "PIX_ONLINE" | "IN_STORE";
}
