import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Brownie Buddies — A Little Piece of Brownie Heaven",
    template: "%s | Brownie Buddies",
  },
  description:
    "Freshly baked happiness in every bite. Handcrafted Belgian chocolate brownies, artisanal combos, sizzling dessert skillets, and velvet hot chocolate.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
  openGraph: {
    title: "Brownie Buddies — A Little Piece of Brownie Heaven",
    description:
      "Freshly baked happiness in every bite. Explore our small-batch artisanal brownies and desserts.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#2C1810",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#FBF6EF] text-[#2B1A12] antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
