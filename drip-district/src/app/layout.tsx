import "./auth-pages.css";
import type { Metadata } from "next";
import { headers, cookies } from "next/headers";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";
import { Header, Footer } from "@/components/StoreShell";
import Chatbot from "@/components/Chatbot";
import WelcomeGate from "@/components/WelcomeGate";
import ComingSoon from "@/components/ComingSoon";
import AnalyticsConsent from "@/components/AnalyticsConsent";
import StoreThemeEffects from "@/components/StoreThemeEffects";
import { getCustomerSession } from "@/lib/customer-auth";
import { hasPreviewAccess } from "@/lib/preview-access";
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
  const comingSoonEnabled = (comingSoonSetting?.value ?? "true") === "true";
  const themeSetting = await prisma.siteSetting.findUnique({
    where: { key: "storeTheme" },
    select: { value: true },
  });
  const storeTheme = ["default", "christmas", "halloween", "valentines", "easter", "summer"].includes(themeSetting?.value ?? "")
    ? themeSetting!.value
    : "default";
  const previewHash = await prisma.siteSetting.findUnique({
    where: { key: "storePreviewPasswordHash" },
    select: { value: true },
  });
  const previewToken = (await cookies()).get("dd_preview_access")?.value;
  const hasAccess = Boolean(previewHash?.value) && await hasPreviewAccess(previewToken);

  if (comingSoonEnabled && !isAdminRoute && !hasAccess) {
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
        <StoreThemeEffects theme={storeTheme} />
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
