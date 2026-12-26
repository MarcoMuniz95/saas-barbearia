import { sql } from "drizzle-orm";
import type { AppDatabase } from "./index";
import {
  saasPlans,
  tenants,
  saasInvoices,
  tenantSettings,
  users,
  barbers,
  services,
  products,
  appointments,
  appointmentItems,
  financialTransactions,
  commissions,
  clubPlans,
  clubSubscriptions,
  loyaltyCards,
  type WeeklySchedule,
} from "./schema";
import { hashPassword } from "@/lib/auth/password";

function buildDefaultSchedule(open = "09:00", close = "20:00"): WeeklySchedule {
  return {
    monday: { enabled: true, open, close, breakStart: "12:30", breakEnd: "13:30" },
    tuesday: { enabled: true, open, close, breakStart: "12:30", breakEnd: "13:30" },
    wednesday: { enabled: true, open, close, breakStart: "12:30", breakEnd: "13:30" },
    thursday: { enabled: true, open, close, breakStart: "12:30", breakEnd: "13:30" },
    friday: { enabled: true, open, close: "21:00", breakStart: "12:30", breakEnd: "13:30" },
    saturday: { enabled: true, open: "09:00", close: "18:00" },
    sunday: { enabled: false, open: "09:00", close: "14:00" },
  };
}

export async function seedDatabaseIfEmpty(
  db: AppDatabase,
  forceReset = false
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.is_super_admin', 'true', true)`);

    const existingPlans = await tx.select().from(saasPlans);
    if (existingPlans.length > 0 && !forceReset) {
      return;
    }

    if (forceReset) {
      await tx.delete(tenants);
      await tx.delete(users);
      await tx.delete(saasPlans);
    }

    const defaultPasswordHash = await hashPassword("demo123");

    // 1. Planos Comerciais do SaaS
    const [starterPlan, proPlan, premiumPlan] = await tx
      .insert(saasPlans)
      .values([
        {
          code: "STARTER",
          name: "Starter",
          description: "Ideal para barbearias iniciantes até 2 profissionais.",
          priceCents: 7990,
          maxBarbers: 2,
          features: {
            financialModule: false,
            subscriptionClub: false,
            loyaltyCard: false,
            productsSales: false,
            customDomain: false,
            hideSaasBranding: false,
            whatsappReminders: true,
          },
        },
        {
          code: "PRO",
          name: "Pro",
          description: "Operação completa com comandas, caixa, comissões e fidelidade.",
          priceCents: 14990,
          maxBarbers: 6,
          features: {
            financialModule: true,
            subscriptionClub: false,
            loyaltyCard: true,
            productsSales: true,
            customDomain: false,
            hideSaasBranding: false,
            whatsappReminders: true,
          },
        },
        {
          code: "PREMIUM",
          name: "Premium White-Label",
          description: "Barbeiros ilimitados, Clube de Assinatura e White-Label 100% puro.",
          priceCents: 24990,
          maxBarbers: 999,
          features: {
            financialModule: true,
            subscriptionClub: true,
            loyaltyCard: true,
            productsSales: true,
            customDomain: true,
            hideSaasBranding: true,
            whatsappReminders: true,
          },
        },
      ])
      .returning();

    // 2. Super Admin da plataforma
    await tx.insert(users).values({
      tenantId: null,
      role: "SUPER_ADMIN",
      name: "Carlos Mendes",
      email: "superadmin@barbersaas.com.br",
      whatsapp: "11999990000",
      cpf: "12345678901",
      passwordHash: defaultPasswordHash,
    });

    // ========================================================================
    // 3. TENANT 1: BARBEARIA VINTAGE 1920 (Escuro / Dourado — Plano PREMIUM)
    // ========================================================================
    const [vintageTenant] = await tx
      .insert(tenants)
      .values({
        slug: "barbearia-vintage",
        name: "Barbearia Vintage 1920",
        documentCpfCnpj: "34567890000112",
        ownerEmail: "dono@barbeariavintage.com.br",
        status: "ACTIVE",
        saasPlanId: premiumPlan.id,
      })
      .returning();

    const vintageHours = buildDefaultSchedule("09:00", "20:00");

    await tx.insert(tenantSettings).values({
      tenantId: vintageTenant.id,
      bannerUrl: "/images/vintage-banner.jpg",
      themeMode: "dark",
      primaryColor: "#D4AF37",
      secondaryColor: "#B45309",
      bgColor: "#0C0B09",
      surfaceColor: "#161411",
      textColor: "#FAFAF9",
      fontPreset: "vintage",
      slogan: "Tradição clássica, navalha afiada e experiência executiva desde 1920.",
      address: "Rua Oscar Freire, 840 - Jardins, São Paulo - SP",
      googleMapsUrl: "https://maps.google.com/?q=Rua+Oscar+Freire+840+Sao+Paulo",
      whatsapp: "11998765432",
      instagram: "@barbeariavintage1920",
      openingHours: vintageHours,
      slotIntervalMin: 45,
      minAdvanceHours: 1,
      cancelPolicyHours: 3,
      requireFullRegistration: false,
      requireDeposit: false,
      depositPercent: 0,
      showSubscriptionClub: true,
      showProducts: true,
      showLoyaltyCard: true,
      onlineDiscountPercent: 5,
      noShowRetentionPercent: 30,
      vipSlotEnabled: true,
      vipSlotMarkupPercent: 20,
      upsellEnabled: true,
    });

    const [
      vintageOwner,
      vintageBarberUser1,
      vintageBarberUser2,
      vintageClient1,
      vintageClientInactive,
    ] = await tx
      .insert(users)
      .values([
        {
          tenantId: vintageTenant.id,
          role: "TENANT_ADMIN",
          name: "Henrique Albuquerque",
          email: "dono@barbeariavintage.com.br",
          whatsapp: "11998765432",
          cpf: "23456789012",
          passwordHash: defaultPasswordHash,
        },
        {
          tenantId: vintageTenant.id,
          role: "BARBER",
          name: "Mestre Rafael Costa",
          email: "rafael@barbeariavintage.com.br",
          whatsapp: "11997771111",
          cpf: "34567890123",
          passwordHash: defaultPasswordHash,
        },
        {
          tenantId: vintageTenant.id,
          role: "BARBER",
          name: "Mateus Ferraz",
          email: "mateus@barbeariavintage.com.br",
          whatsapp: "11997772222",
          cpf: "45678901234",
          passwordHash: defaultPasswordHash,
        },
        {
          tenantId: vintageTenant.id,
          role: "CLIENT",
          name: "Gabriel Silveira",
          email: "cliente@barbeariavintage.com.br",
          whatsapp: "11995554444",
          cpf: "56789012345",
          passwordHash: defaultPasswordHash,
          lastVisitAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        },
        {
          tenantId: vintageTenant.id,
          role: "CLIENT",
          name: "Rodrigo Vasconcelos",
          email: "rodrigo@email.com.br",
          whatsapp: "11994443333",
          cpf: "67890123456",
          passwordHash: defaultPasswordHash,
          lastVisitAt: new Date(Date.now() - 42 * 24 * 60 * 60 * 1000),
        },
      ])
      .returning();

    void vintageOwner;
    void vintageClientInactive;

    const [vBarber1, vBarber2, vBarber3] = await tx
      .insert(barbers)
      .values([
        {
          tenantId: vintageTenant.id,
          userId: vintageBarberUser1.id,
          name: "Mestre Rafael Costa",
          specialty: "Cortes Clássicos & Barba na Toalha Quente",
          bio: "15 anos de experiência em visagismo masculino e navalha tradicional.",
          avatarUrl: "/images/barber-rafael.jpg",
          commissionType: "PERCENT",
          commissionValue: 50,
          workingHours: vintageHours,
        },
        {
          tenantId: vintageTenant.id,
          userId: vintageBarberUser2.id,
          name: "Mateus Ferraz",
          specialty: "Tesoura Executiva & Camuflagem",
          bio: "Especialista em acabamento clássico para executivos e noivos.",
          avatarUrl: "/images/barber-mateus.jpg",
          commissionType: "PERCENT",
          commissionValue: 45,
          workingHours: vintageHours,
        },
        {
          tenantId: vintageTenant.id,
          userId: null,
          name: "Eduardo Nogueira",
          specialty: "Barboterapia & Massagem Facial",
          bio: "Referência em ritual completo de barba com óleos essenciais.",
          avatarUrl: "/images/barber-eduardo.jpg",
          commissionType: "FIXED",
          commissionValue: 3500,
          workingHours: vintageHours,
        },
      ])
      .returning();

    const [vSvc1, vSvc2, vSvcCombo] = await tx
      .insert(services)
      .values([
        {
          tenantId: vintageTenant.id,
          name: "Corte Clássico Executivo",
          description: "Corte na tesoura e máquina com lavagem revigorante e finalização com pomada matte.",
          category: "Cabelo",
          priceCents: 7500,
          durationMin: 45,
          isCombo: false,
          featured: true,
        },
        {
          tenantId: vintageTenant.id,
          name: "Barba Real na Toalha Quente",
          description: "Ritual tradicional com toalha quente aromática, navalha e balm pós-barba.",
          category: "Barba",
          priceCents: 6000,
          durationMin: 45,
          isCombo: false,
          featured: false,
        },
        {
          tenantId: vintageTenant.id,
          name: "Combo Gentleman (Corte + Barba Real)",
          description: "Experiência completa 1920 com café espresso ou dose de whisky cortesia.",
          category: "Combos",
          priceCents: 12500,
          durationMin: 90,
          isCombo: true,
          featured: true,
        },
        {
          tenantId: vintageTenant.id,
          name: "Camuflagem de Fios Brancos",
          description: "Pigmentação discreta e natural sem efeito artificial.",
          category: "Estética",
          priceCents: 6500,
          durationMin: 45,
          isCombo: false,
          featured: false,
        },
      ])
      .returning();

    void vSvc2;

    await tx.insert(products).values([
      {
        tenantId: vintageTenant.id,
        name: "Pomada Matte Vintage 120g",
        description: "Alta fixação com efeito seco natural e acabamento limpo.",
        priceCents: 5500,
        stockQty: 24,
        commissionPercent: 15,
        imageUrl: "/images/prod-pomada-vintage.jpg",
      },
      {
        tenantId: vintageTenant.id,
        name: "Óleo para Barba Cedro & Âmbar 30ml",
        description: "Hidratação profunda com fragrância amadeirada de cedro.",
        priceCents: 4800,
        stockQty: 18,
        commissionPercent: 15,
        imageUrl: "/images/prod-oleo-vintage.jpg",
      },
    ]);

    const [vintageClub] = await tx
      .insert(clubPlans)
      .values([
        {
          tenantId: vintageTenant.id,
          name: "Clube Cavalheiro Ilimitado",
          description: "Corte e barba ilimitados todos os meses + 15% OFF em produtos.",
          priceCents: 18990,
          monthlyLimit: null,
          benefits: [
            "Cortes clássicos ilimitados no mês",
            "Barba na toalha quente inclusa",
            "15% de desconto em pomadas e óleos",
            "Bebida cortesia em toda visita",
          ],
        },
        {
          tenantId: vintageTenant.id,
          name: "Plano Executivo (4 Cortes/mês)",
          description: "Mantenha o corte alinhado toda semana com economia.",
          priceCents: 13990,
          monthlyLimit: 4,
          benefits: [
            "Até 4 cortes executivos por mês",
            "Prioridade na agenda de sexta e sábado",
          ],
        },
      ])
      .returning();

    await tx.insert(clubSubscriptions).values({
      tenantId: vintageTenant.id,
      clientId: vintageClient1.id,
      clubPlanId: vintageClub.id,
      status: "ACTIVE",
      cutsUsedMonth: 2,
      renewsAt: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
    });

    await tx.insert(loyaltyCards).values({
      tenantId: vintageTenant.id,
      clientId: vintageClient1.id,
      stampsEarned: 7,
      stampsRequired: 10,
      rewardsClaimed: 1,
    });

    // Agendamentos & Financeiro Vintage
    const today10h = new Date();
    today10h.setHours(10, 0, 0, 0);
    const today11h30 = new Date(today10h.getTime() + 90 * 60 * 1000);

    const today14h15 = new Date();
    today14h15.setHours(14, 15, 0, 0);
    const today15h00 = new Date(today14h15.getTime() + 45 * 60 * 1000);

    const today15h = new Date();
    today15h.setHours(15, 0, 0, 0);
    const today15h45 = new Date(today15h.getTime() + 45 * 60 * 1000);

    const today16h30 = new Date();
    today16h30.setHours(16, 30, 0, 0);
    const today17h15 = new Date(today16h30.getTime() + 45 * 60 * 1000);

    const [vApptDone, vApptUpcoming, vApptEduardo, vApptRafaelPm] = await tx
      .insert(appointments)
      .values([
        {
          tenantId: vintageTenant.id,
          clientId: vintageClient1.id,
          clientName: vintageClient1.name,
          clientWhatsapp: vintageClient1.whatsapp,
          barberId: vBarber1.id,
          startAt: today10h,
          endAt: today11h30,
          totalDurationMin: 90,
          totalPriceCents: 12500,
          status: "COMPLETED",
          paymentMethod: "PIX",
          prepaidStatus: "PIX_ONLINE_PAID",
          notes: "Cliente assinante VIP",
        },
        {
          tenantId: vintageTenant.id,
          clientId: null,
          clientName: "Marcelo Tavares",
          clientWhatsapp: "11993332222",
          barberId: vBarber2.id,
          startAt: today15h,
          endAt: today15h45,
          totalDurationMin: 45,
          totalPriceCents: 7500,
          status: "CONFIRMED",
          notes: "Primeira visita pelo Instagram",
        },
        {
          tenantId: vintageTenant.id,
          clientId: null,
          clientName: "André Camargo",
          clientWhatsapp: "11988112233",
          barberId: vBarber3.id,
          startAt: today14h15,
          endAt: today15h00,
          totalDurationMin: 45,
          totalPriceCents: 6000,
          status: "CONFIRMED",
          paymentMethod: "PIX",
          prepaidStatus: "PIX_ONLINE_PAID",
          notes: "Barba completa na toalha quente",
        },
        {
          tenantId: vintageTenant.id,
          clientId: vintageClient1.id,
          clientName: vintageClient1.name,
          clientWhatsapp: vintageClient1.whatsapp,
          barberId: vBarber1.id,
          startAt: today16h30,
          endAt: today17h15,
          totalDurationMin: 45,
          totalPriceCents: 7500,
          status: "CONFIRMED",
          notes: "Manutenção semanal do clube",
        },
      ])
      .returning();

    await tx.insert(appointmentItems).values([
      {
        tenantId: vintageTenant.id,
        appointmentId: vApptDone.id,
        itemType: "SERVICE",
        referenceId: vSvcCombo.id,
        nameSnapshot: vSvcCombo.name,
        priceCents: 12500,
        durationMin: 90,
        quantity: 1,
      },
      {
        tenantId: vintageTenant.id,
        appointmentId: vApptUpcoming.id,
        itemType: "SERVICE",
        referenceId: vSvc1.id,
        nameSnapshot: vSvc1.name,
        priceCents: 7500,
        durationMin: 45,
        quantity: 1,
      },
      {
        tenantId: vintageTenant.id,
        appointmentId: vApptEduardo.id,
        itemType: "SERVICE",
        referenceId: vSvc2.id,
        nameSnapshot: vSvc2.name,
        priceCents: 6000,
        durationMin: 45,
        quantity: 1,
      },
      {
        tenantId: vintageTenant.id,
        appointmentId: vApptRafaelPm.id,
        itemType: "SERVICE",
        referenceId: vSvc1.id,
        nameSnapshot: vSvc1.name,
        priceCents: 7500,
        durationMin: 45,
        quantity: 1,
      },
    ]);

    await tx.insert(financialTransactions).values({
      tenantId: vintageTenant.id,
      appointmentId: vApptDone.id,
      type: "INCOME",
      category: "Comanda",
      paymentMethod: "PIX",
      amountCents: 12500,
      description: `Comanda #1 — ${vintageClient1.name} (${vSvcCombo.name})`,
    });

    await tx.insert(commissions).values({
      tenantId: vintageTenant.id,
      barberId: vBarber1.id,
      appointmentId: vApptDone.id,
      grossAmountCents: 12500,
      commissionAmountCents: 6250,
      ruleSnapshot: "50% sobre serviços",
      status: "PENDING",
    });

    // ========================================================================
    // 4. TENANT 2: CORTE URBANO STUDIO (Claro / Minimalista — Plano PRO)
    // ========================================================================
    const [urbanoTenant] = await tx
      .insert(tenants)
      .values({
        slug: "corte-urbano",
        name: "Corte Urbano Studio",
        documentCpfCnpj: "98765432000188",
        ownerEmail: "dono@corteurbano.com.br",
        status: "ACTIVE",
        saasPlanId: proPlan.id,
      })
      .returning();

    const urbanoHours = buildDefaultSchedule("10:00", "21:00");

    await tx.insert(tenantSettings).values({
      tenantId: urbanoTenant.id,
      bannerUrl: "/images/urbano-banner.jpg",
      themeMode: "light",
      primaryColor: "#1D4ED8",
      secondaryColor: "#0F172A",
      bgColor: "#F8FAFC",
      surfaceColor: "#FFFFFF",
      textColor: "#0F172A",
      fontPreset: "modern",
      slogan: "Estética urbana, fade milimétrico e agendamento rápido sem fila.",
      address: "Av. Paulista, 1578 - Bela Vista, São Paulo - SP",
      googleMapsUrl: "https://maps.google.com/?q=Av+Paulista+1578+Sao+Paulo",
      whatsapp: "11991234567",
      instagram: "@corteurbanostudio",
      openingHours: urbanoHours,
      slotIntervalMin: 30,
      minAdvanceHours: 1,
      cancelPolicyHours: 2,
      requireFullRegistration: false,
      requireDeposit: false,
      depositPercent: 0,
      showSubscriptionClub: false,
      showProducts: true,
      showLoyaltyCard: true,
      onlineDiscountPercent: 5,
      noShowRetentionPercent: 25,
      vipSlotEnabled: false,
      vipSlotMarkupPercent: 15,
      upsellEnabled: true,
    });

    const [urbanoOwner, urbanoBarberUser1, urbanoClient1] = await tx
      .insert(users)
      .values([
        {
          tenantId: urbanoTenant.id,
          role: "TENANT_ADMIN",
          name: "Thiago Ribeiro",
          email: "dono@corteurbano.com.br",
          whatsapp: "11991234567",
          cpf: "78901234567",
          passwordHash: defaultPasswordHash,
        },
        {
          tenantId: urbanoTenant.id,
          role: "BARBER",
          name: "Lucas Martins (Fade Master)",
          email: "lucas@corteurbano.com.br",
          whatsapp: "11992223333",
          cpf: "89012345678",
          passwordHash: defaultPasswordHash,
        },
        {
          tenantId: urbanoTenant.id,
          role: "CLIENT",
          name: "Pedro Henrique Alves",
          email: "cliente@corteurbano.com.br",
          whatsapp: "11996667777",
          cpf: "90123456789",
          passwordHash: defaultPasswordHash,
          lastVisitAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        },
      ])
      .returning();

    void urbanoOwner;

    const [uBarber1, uBarber2] = await tx
      .insert(barbers)
      .values([
        {
          tenantId: urbanoTenant.id,
          userId: urbanoBarberUser1.id,
          name: "Lucas Martins",
          specialty: "Degradê Americano, Taper Fade & Freestyle",
          bio: "Especialista em cortes urbanos modernos e transições limpas.",
          avatarUrl: "/images/barber-lucas.jpg",
          commissionType: "PERCENT",
          commissionValue: 50,
          workingHours: urbanoHours,
        },
        {
          tenantId: urbanoTenant.id,
          userId: null,
          name: "Caio Santana",
          specialty: "Platinado Global & Alinhamento",
          bio: "Colorimetria masculina, platinado seguro e barba alinhada.",
          avatarUrl: "/images/barber-caio.jpg",
          commissionType: "PERCENT",
          commissionValue: 40,
          workingHours: urbanoHours,
        },
      ])
      .returning();

    void uBarber2;

    const [uSvcFade] = await tx
      .insert(services)
      .values([
        {
          tenantId: urbanoTenant.id,
          name: "Fade Urbano (Low / Mid / High)",
          description: "Degradê preciso com acabamento na navalha e finalização texturizada.",
          category: "Cabelo",
          priceCents: 6000,
          durationMin: 30,
          isCombo: false,
          featured: true,
        },
        {
          tenantId: urbanoTenant.id,
          name: "Barba Alinhada Express",
          description: "Desenho simétrico na navalha com gel refrescante.",
          category: "Barba",
          priceCents: 4000,
          durationMin: 30,
          isCombo: false,
          featured: false,
        },
        {
          tenantId: urbanoTenant.id,
          name: "Combo Street (Fade + Barba + Sobrancelha)",
          description: "Visual completo renovado em 60 minutos.",
          category: "Combos",
          priceCents: 9500,
          durationMin: 60,
          isCombo: true,
          featured: true,
        },
      ])
      .returning();

    await tx.insert(products).values([
      {
        tenantId: urbanoTenant.id,
        name: "Pó Modelador Volume Matte 15g",
        description: "Textura instantânea e volume para cortes modernos.",
        priceCents: 4500,
        stockQty: 30,
        commissionPercent: 10,
        imageUrl: "/images/prod-po-urbano.jpg",
      },
    ]);

    await tx.insert(loyaltyCards).values({
      tenantId: urbanoTenant.id,
      clientId: urbanoClient1.id,
      stampsEarned: 4,
      stampsRequired: 10,
      rewardsClaimed: 0,
    });

    const today14h = new Date();
    today14h.setHours(14, 0, 0, 0);
    const today14h30 = new Date(today14h.getTime() + 30 * 60 * 1000);

    const [uAppt] = await tx
      .insert(appointments)
      .values({
        tenantId: urbanoTenant.id,
        clientId: urbanoClient1.id,
        clientName: urbanoClient1.name,
        clientWhatsapp: urbanoClient1.whatsapp,
        barberId: uBarber1.id,
        startAt: today14h,
        endAt: today14h30,
        totalDurationMin: 30,
        totalPriceCents: 6000,
        status: "COMPLETED",
        paymentMethod: "CARD",
      })
      .returning();

    await tx.insert(appointmentItems).values({
      tenantId: urbanoTenant.id,
      appointmentId: uAppt.id,
      itemType: "SERVICE",
      referenceId: uSvcFade.id,
      nameSnapshot: uSvcFade.name,
      priceCents: 6000,
      durationMin: 30,
      quantity: 1,
    });

    await tx.insert(financialTransactions).values({
      tenantId: urbanoTenant.id,
      appointmentId: uAppt.id,
      type: "INCOME",
      category: "Comanda",
      paymentMethod: "CARD",
      amountCents: 6000,
      description: `Comanda #1 — ${urbanoClient1.name} (${uSvcFade.name})`,
    });

    await tx.insert(commissions).values({
      tenantId: urbanoTenant.id,
      barberId: uBarber1.id,
      appointmentId: uAppt.id,
      grossAmountCents: 6000,
      commissionAmountCents: 3000,
      ruleSnapshot: "50% sobre serviços",
      status: "PENDING",
    });

    // Faturas SaaS para painel Super Admin (MRR)
    await tx.insert(saasInvoices).values([
      {
        tenantId: vintageTenant.id,
        amountCents: premiumPlan.priceCents,
        status: "PAID",
        gateway: "asaas",
        externalId: "pay_vintage_001",
        dueDate: new Date(),
        paidAt: new Date(),
      },
      {
        tenantId: urbanoTenant.id,
        amountCents: proPlan.priceCents,
        status: "PAID",
        gateway: "asaas",
        externalId: "pay_urbano_001",
        dueDate: new Date(),
        paidAt: new Date(),
      },
    ]);

    void starterPlan;
  });
}
