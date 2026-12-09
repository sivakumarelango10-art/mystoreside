import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/toast";

const body = Inter({ subsets: ["latin"], variable: "--ff-body", display: "swap" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--ff-display", display: "swap" });
const logo = Fraunces({ subsets: ["latin"], weight: ["700"], variable: "--ff-logo", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Storehub — your shop, one link away", template: "%s · Storehub" },
  description:
    "Turn Instagram and WhatsApp chats into a real online store. Add products, share one link, take UPI and COD orders. Zero commission.",
};

export const viewport: Viewport = {
  themeColor: "#17140f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${display.variable} ${logo.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
