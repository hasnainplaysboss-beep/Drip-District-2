import "./auth-pages.css";
import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";
import { Header, Footer } from "@/components/StoreShell";
import Chatbot from "@/components/Chatbot";
import WelcomeGate from "@/components/WelcomeGate";
import ComingSoon from "@/components/ComingSoon";
import AnalyticsConsent from "@/components/AnalyticsConsent";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.dripplugz.co.uk"),
  title: "Drip Plugz | Official Online Store",
  description: "Shop the latest clothing, accessories and electronics at Drip Plugz.",
  alternates: { canonical: "/" },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-pathname") || "/";
  const isAdminRoute = pathname.startsWith("/admin");
  const comingSoonSetting = await prisma.siteSetting.findUnique({
    where: { key: "storeComingSoon" },
    select: { value: true },
  });
  const comingSoon = (comingSoonSetting?.value ?? "true") === "true" && !isAdminRoute;

  if (comingSoon) {
    return (
      <html lang="en">
        <body><ComingSoon /></body>
      </html>
    );
  }

  const session = await getCustomerSession();
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <WelcomeGate isLoggedIn={Boolean(session)} />
          <Header />
          <main>{children}</main>
          <Footer />
          <AnalyticsConsent />
          <Chatbot />
        </CartProvider>
      </body>
    </html>
  );
}
