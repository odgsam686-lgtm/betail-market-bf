import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";

import { AppChrome } from "@/components/app-chrome";
import { getCurrentSession } from "@/lib/auth/session";

import "./globals.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans"
});

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display"
});

export const metadata: Metadata = {
  title: "Zeta Betail",
  description:
    "Web app de vente securisee de betail et volaille avec vendeurs verifies, paiement echelonne et fonds bloques."
};

export default async function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  const session = await getCurrentSession();

  return (
    <html lang="fr" className={`${sans.variable} ${display.variable}`}>
      <body>
        <AppChrome session={session}>{children}</AppChrome>
      </body>
    </html>
  );
}
