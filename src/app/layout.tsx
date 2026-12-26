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
import { ToastProvider } from "@/components/ui/toast";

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
  title: "barberGESTOR — Plataforma de Agendamento e Gestão para Barbearias",
  description:
    "Sistema completo para barbearias com vitrine exclusiva com a sua marca, agendamento online 24h, agenda por barbeiro, comandas, comissões e clube de assinatura.",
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
      <body className="min-h-screen bg-[#FAF9F6] font-sans text-stone-900">
        <ToastProvider>
          {children}
          {showDevSwitcher && <DevRoleSwitcher session={session} />}
        </ToastProvider>
      </body>
    </html>
  );
}
