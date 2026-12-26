import type { Metadata } from "next";
import {
  Inter,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import "./globals.css";
import { getServerSession } from "@/lib/auth/session";
import { DevRoleSwitcher } from "@/components/dev/dev-role-switcher";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BarberSaaS — Plataforma Multi-Tenant & White-Label para Barbearias",
  description:
    "SaaS B2B completo para barbearias com agendamento mobile-first, personalização White-Label em tempo real, comandas, comissões e clube de assinatura.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  const showDevSwitcher =
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${playfair.variable} ${jakarta.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900">
        {children}
        {showDevSwitcher && <DevRoleSwitcher session={session} />}
      </body>
    </html>
  );
}
