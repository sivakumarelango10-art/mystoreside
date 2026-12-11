import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope, Sora } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/toast";
import { MotionProvider } from "@/components/motion";

// Sora and Manrope are SINC's type pairing; Fraunces is kept for the Storehub wordmark only.
const body = Manrope({ subsets: ["latin"], variable: "--ff-body", display: "swap" });
const display = Sora({ subsets: ["latin"], variable: "--ff-display", display: "swap" });
const logo = Fraunces({ subsets: ["latin"], weight: ["700"], variable: "--ff-logo", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Storehub — your shop, one link away", template: "%s · Storehub" },
  description:
    "Turn Instagram and WhatsApp chats into a real online store. Add products, share one link, take UPI and COD orders. Zero commission. A product of SINC.",
  applicationName: "Storehub",
  creator: "SINC",
  publisher: "SINC",
  authors: [{ name: "SINC", url: "https://www.sincommunity.in" }],
};

export const viewport: Viewport = {
  themeColor: "#081c44",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${display.variable} ${logo.variable}`}>
      <body>
        <MotionProvider>
          <ToastProvider>{children}</ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
