import Link from "next/link";

const faqs = [
  { q: "What does Drip Plugz sell?", a: "Drip Plugz is an online store for clothing, electronics and accessories. Browse the Shop, Clothing, Tech and Accessories sections to see the current range." },
  { q: "How do I choose the right size?", a: "Check the size and fit information on the individual product page before adding an item to your basket. Sizing can vary between products and brands. If a listing does not answer your question, contact us before ordering." },
  { q: "Can I choose a colour or size?", a: "Where a product has options, select the available colour and size on its product page. Only options shown as available can be ordered. The product gallery may switch to a matching image when you select a colour." },
  { q: "How much is delivery?", a: "The checkout shows the delivery options available for your basket. Current UK checkout pricing is £3.99 for standard delivery on baskets below £75, free standard UK delivery on qualifying baskets of £75 or more, and £4.99 for next-day delivery where available." },
  { q: "How long will delivery take?", a: "Delivery estimates depend on the product, stock location, destination and service selected. Check the estimate shown on the product page or at checkout. Tracking details are provided when available." },
  { q: "How do I track my order?", a: "Use the Track Order link in the account menu or open My Orders in your customer account. Keep your order reference and tracking number handy if you contact support." },
  { q: "Can I change or cancel an order?", a: "Contact us as soon as possible with your order reference. We will try to help before the order enters fulfilment or is dispatched, but changes cannot be guaranteed once processing has started. Your legal cancellation rights still apply." },
  { q: "Can I return something if I change my mind?", a: "For most online purchases, UK consumers can notify the retailer within 14 days of receiving the goods that they wish to cancel, then normally have a further 14 days to return them. Some legal exceptions apply, including certain personalised or sealed hygiene items. See our Returns page and contact us for return instructions." },
  { q: "What if my item is faulty or not as described?", a: "Contact us with your order number, a description of the issue and clear photos if relevant. Your statutory rights for faulty or misdescribed goods are not affected by our returns process." },
  { q: "Which payment methods can I use?", a: "The payment methods available to you are displayed securely at checkout when you continue to our payment provider. Availability may depend on your device, location and the provider's checks." },
  { q: "How do discount codes work?", a: "Enter your code in the discount-code box at checkout and apply it before paying. Codes are subject to their expiry dates, minimum spend, eligible products and usage limits. Some codes may be limited to one use per customer." },
  { q: "Where can I see an unpaid order?", a: "Sign in and open My Orders. If an order is still pending and its original payment session is available, use the Proceed to Pay button. If the payment session has expired, follow the checkout instructions to place a new order." },
  { q: "Can I create an account or save products?", a: "Yes. Use the account icon to access your account and orders. You can also save products to your wishlist; sign in where prompted so your saved items can be linked to your account." },
  { q: "How do I leave a review?", a: "Where product reviews are enabled, open the relevant product page and use its review section. Please keep reviews honest, relevant and based on your experience." },
  { q: "How do I contact Drip Plugz?", a: "Use our Contact Us form and include your order reference if your question is about an existing order. Do not send full card details or passwords." },
];

export default function FAQPage() {
  return (
    <section className="section" style={{ maxWidth: 900, margin: "0 auto", padding: "56px 22px 90px" }}>
      <div className="eyebrow">DRIP PLUGZ · HELP CENTRE</div>
      <h1 className="section-heading">FREQUENTLY ASKED QUESTIONS</h1>
      <p style={{ lineHeight: 1.8, color: "var(--muted, #666)", margin: "12px 0 28px" }}>Quick answers about shopping, clothing, tech, accessories, payments, delivery and returns.</p>
      <div style={{ borderTop: "1px solid #333" }}>
        {faqs.map((item) => (
          <details key={item.q} style={{ borderBottom: "1px solid #333", padding: "18px 2px" }}>
            <summary style={{ cursor: "pointer", fontWeight: 800, lineHeight: 1.5 }}>{item.q}</summary>
            <p style={{ lineHeight: 1.8, margin: "12px 0 2px", color: "var(--muted, #666)" }}>{item.a}</p>
          </details>
        ))}
      </div>
      <p style={{ lineHeight: 1.8, marginTop: 28 }}>Still need help? <Link href="/contact">Contact our team</Link>.</p>
    </section>
  );
}
