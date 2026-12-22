import "./auth-pages.css";
import type { Metadata } from "next";
import { headers, cookies } from "next/headers";
import { redirect } from "next/navigation";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";
import { Header, Footer } from "@/components/StoreShell";
import Chatbot from "@/components/Chatbot";
import StoreNotice from "@/components/StoreNotice";
import ComingSoon from "@/components/ComingSoon";
import SeasonalEffects from "@/components/SeasonalEffects";
import AnalyticsConsent from "@/components/AnalyticsConsent";
import { getCustomerSession } from "@/lib/customer-auth";
import { hasPreviewAccess } from "@/lib/preview-access";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.dripplugz.co.uk"),
  title: "Drip Plugz | Official Online Store",
  description: "Shop the latest clothing, accessories and electronics at Drip Plugz.",
  alternates: { canonical: "/" },
  icons: {
    icon: [{ url: "/favicon.png", sizes: "180x180", type: "image/png" }],
    apple: [{ url: "/favicon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Drip Plugz",
    statusBarStyle: "black-translucent",
  },
  applicationName: "Drip Plugz",
  themeColor: "#080808",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-pathname") || "/";
  const isAdminRoute = pathname.startsWith("/admin");
  const [comingSoonSetting, previewHash, seasonalSetting, releaseSetting, noticeMessageSetting, noticeEnabledSetting] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: "storeComingSoon" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storePreviewPasswordHash" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storeSeasonalTheme" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storeReleaseAt" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storeNoticeMessage" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storeNoticeEnabled" }, select: { value: true } }),
  ]);
  const comingSoonEnabled = (comingSoonSetting?.value ?? "true") === "true";
  const previewToken = (await cookies()).get("dd_preview_access")?.value;
  const hasAccess = Boolean(previewHash?.value) && await hasPreviewAccess(previewToken);

  if (comingSoonEnabled && !isAdminRoute && !hasAccess) {
    return (
      <html lang="en">
        <body><ComingSoon releaseAt={releaseSetting?.value ?? null} /></body>
      </html>
    );
  }

  const session = await getCustomerSession();
  if (pathname === "/checkout" && !session) redirect("/login?redirect=%2Fcheckout");
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <SeasonalEffects theme={seasonalSetting?.value ?? "none"} />
          {noticeEnabledSetting?.value === "true" && noticeMessageSetting?.value?.trim() ? <StoreNotice message={noticeMessageSetting.value} /> : null}
          <Header isLoggedIn={Boolean(session)} />
          <main>{children}</main>
          <Footer />
          <AnalyticsConsent />
          <Chatbot />
        </CartProvider>
      </body>
    </html>
  );
}
