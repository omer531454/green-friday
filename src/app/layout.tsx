import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display", weight: ["500", "700"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Green Friday — Skip the car. Plant a tree.", template: "%s · Green Friday" },
  description: "Laat de auto staan. Pak het OV. Maak impact. Samen planten we bomen voor een groenere toekomst.",
  openGraph: {
    title: "Green Friday — Black Friday? Make it green.",
    description: "Pak het OV, upload je foto en wij zeggen een boom namens jou toe.",
    locale: "nl_NL",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#0b2a1a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" className={`${inter.variable} ${display.variable}`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
