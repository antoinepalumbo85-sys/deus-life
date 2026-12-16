import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { RegisterSW } from "@/components/RegisterSW";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "Deus Life",
  description: "Mon tableau de bord 2027 : études, sport, sommeil, routines.",
  appleWebApp: { capable: true, title: "Deus Life", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#F4F1EC", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={manrope.variable}>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
