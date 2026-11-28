
import "./auth-pages.css";
import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";
import { Header, Footer } from "@/components/StoreShell";
import Chatbot from "@/components/Chatbot";

export const metadata: Metadata = {
  title: "Drip Plugz | Designer Clothing, Tech & Accessories",
  description:
    "Shop Drip Plugz for designer clothing, electronics and accessories. Discover premium brands, sought-after styles and the latest essentials all in one destination.",
  openGraph: {
    title: "Drip Plugz | Designer Clothing, Tech & Accessories",
    description:
      "Shop Drip Plugz for designer clothing, electronics and accessories. Discover premium brands, sought-after styles and the latest essentials all in one destination.",
    siteName: "Drip Plugz",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Drip Plugz | Designer Clothing, Tech & Accessories",
    description:
      "Shop Drip Plugz for designer clothing, electronics and accessories. Discover premium brands, sought-after styles and the latest essentials all in one destination.",
  },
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
