import type { Metadata } from "next";
import { Manrope, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { RequirementsProvider } from "@/hooks/useRequirements";
import { getSiteUrl } from "@/config/env";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "DishaEnterprises | Drip Irrigation Components & Black Ghadi Pipe",
    template: "%s | DishaEnterprises",
  },
  description:
    "DishaEnterprises supplies precision drip irrigation components, connectors, grommets, take-offs, end caps, punches, stakes, and black lay-flat Ghadi pipes for modern agricultural networks.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "DishaEnterprises",
    title: "DishaEnterprises | Reliable Irrigation Components. Better Farming.",
    description:
      "Browse agricultural drip irrigation fittings, accessories, and Black Ghadi Pipe. Select multiple components and submit a unified requirement enquiry.",
    images: ["/images/hero-irrigation.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8FAF5] text-[#202820]">
        <RequirementsProvider>
          {children}
          <Toaster
            position="bottom-right"
            richColors
            toastOptions={{
              className: "font-sans border border-[#dce5d7]",
            }}
          />
        </RequirementsProvider>
      </body>
    </html>
  );
}
