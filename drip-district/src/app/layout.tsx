

import "./auth-pages.css";
import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";
import { Header, Footer } from "@/components/StoreShell";
import Chatbot from "@/components/Chatbot";

export const metadata = {
  title: "Drip Plugz",
  description: "Drip Plugz — your destination for streetwear.",
};
  verification: {
    google: "xPmMuxMa-tBKyBxvrjgswduQfOs5oZr7qoDjNrCR00o",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-GB">
      <body>
        <CartProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <Chatbot />
        </CartProvider>
      </body>
    </html>
  );
}
