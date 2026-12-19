

import "./auth-pages.css";
import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";
import { Header, Footer } from "@/components/StoreShell";
import Chatbot from "@/components/Chatbot";
import WelcomeGate from "@/components/WelcomeGate";
import { getCustomerSession } from "@/lib/customer-auth";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.dripplugz.co.uk"),
  title: "Drip Plugz | Official Online Store",
  description: "Shop the latest clothing, accessories and electronics at Drip Plugz.",
  alternates: {
    canonical: "/",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCustomerSession();

  return (
    <html lang="en">
      <body>
        <CartProvider>
          <WelcomeGate isLoggedIn={Boolean(session)} />
          <Header />
          <main>{children}</main>
          <Footer />
          <Chatbot />
        </CartProvider>
      </body>
    </html>
  );
}
