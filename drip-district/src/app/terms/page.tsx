import Link from "next/link";

const h = { marginTop: 28, marginBottom: 10, fontSize: 20, fontWeight: 800 } as const;
const p = { lineHeight: 1.8, margin: "10px 0", color: "var(--muted, #666)" } as const;

export default function TermsPage() {
  return (
    <section className="section" style={{ maxWidth: 900, margin: "0 auto", padding: "56px 22px 90px" }}>
      <div className="eyebrow">DRIP PLUGZ · SHOP WITH CONFIDENCE</div>
      <h1 className="section-heading">TERMS &amp; CONDITIONS</h1>
      <p style={p}>Last updated: 20 December 2026</p>
      <p style={p}>These terms apply when you browse or place an order through the Drip Plugz website. Please read them before ordering. Nothing in these terms affects rights you have under UK consumer law.</p>

      <h2 style={h}>1. About Drip Plugz</h2>
      <p style={p}>Drip Plugz is an online store offering clothing, electronics and accessories. If you have a question about these terms or an order, contact us through our <Link href="/contact">Contact Us</Link> page.</p>

      <h2 style={h}>2. Product information and availability</h2>
      <p style={p}>We aim to show product descriptions, images, colours, sizes, specifications and prices accurately. Colours can look different depending on your screen, and product images may be illustrative. Please check the product listing and selected options before ordering. Products are subject to availability. If an item becomes unavailable after you order, we will contact you and arrange an appropriate refund for any amount paid for that item.</p>

      <h2 style={h}>3. Prices, discounts and payment</h2>
      <p style={p}>Prices are shown in pounds sterling (£) unless stated otherwise. Any delivery charge and applicable discount are shown in the checkout before you pay. Discount codes are subject to their stated eligibility, expiry date and usage limits; a code may be refused if it is expired, invalid or the order does not meet its conditions. Unless the offer says otherwise, discounts cannot be exchanged for cash.</p>
      <p style={p}>Payments are processed through the payment methods presented at checkout. Your payment details are handled by the relevant payment provider. An order is not confirmed as paid until the payment provider confirms successful payment. If a payment is declined or interrupted, check your account orders or return to checkout before placing another order to avoid duplicates.</p>

      <h2 style={h}>4. Orders and order changes</h2>
      <p style={p}>Please check your basket, delivery details, selected sizes and colours before submitting an order. We may contact you if information is missing or appears incorrect. If you need to change or cancel an order, contact us as soon as possible. We cannot guarantee changes once an order has entered fulfilment or has been dispatched. Your statutory cancellation and refund rights still apply.</p>

      <h2 style={h}>5. Delivery</h2>
      <p style={p}>Available delivery options, charges and estimates are shown on eligible product pages or at checkout. The current checkout offers free UK standard delivery on qualifying baskets of £75 or more; where available, standard UK delivery below that threshold is £3.99 and next-day delivery is £4.99. Availability and estimates can vary by product, stock location and destination. Delivery estimates are not guaranteed dates unless expressly stated.</p>
      <p style={p}>Please provide a complete and accurate delivery address. If tracking is available, use the tracking details supplied with your order. If your parcel appears delayed or delivered but you cannot find it, contact us with your order reference.</p>

      <h2 style={h}>6. Returns, cancellations and faulty goods</h2>
      <p style={p}>For most online purchases, you have a legal right to cancel within 14 days after receiving the goods, without giving a reason. You then normally have a further 14 days to send the goods back after telling us you wish to cancel. Contact us before returning an item so we can provide the return instructions. The law provides exceptions for certain goods, including some personalised items and sealed goods that are unsuitable for return for health or hygiene reasons once unsealed.</p>
      <p style={p}>If you cancel under the statutory cancellation rules, we will refund the amount due, including the cost of our least expensive standard delivery option where required by law. We may wait to refund until we receive the goods back or you provide evidence that you sent them, whichever happens first. You may be responsible for the direct cost of returning goods unless the item is faulty or we have agreed otherwise.</p>
      <p style={p}>Your rights for goods that are faulty, not as described or not fit for purpose are separate and are not reduced by this policy. See our <Link href="/returns">Returns &amp; Refunds</Link> page or <Link href="/contact">contact us</Link> for help.</p>

      <h2 style={h}>7. Customer accounts and reviews</h2>
      <p style={p}>You are responsible for keeping your account sign-in details secure and for activity carried out through your account. Please provide accurate information and tell us if you believe someone has accessed your account without permission. Reviews should be genuine and relevant to the product. Do not post unlawful, abusive, misleading, private or infringing content. We may moderate or remove content that breaches these rules.</p>

      <h2 style={h}>8. Website use and intellectual property</h2>
      <p style={p}>Website text, branding, graphics, product photography and other content are owned by or licensed to the relevant rights holder. You may use the website for personal shopping, but must not copy, exploit, interfere with or misuse the website or its content without permission. You must not attempt to disrupt the website, bypass security or submit malicious code.</p>

      <h2 style={h}>9. Liability</h2>
      <p style={p}>Nothing in these terms excludes or limits liability where it would be unlawful to do so, including liability for death or personal injury caused by negligence, fraud, or your statutory consumer rights. If we are responsible for a loss, we will only limit liability to the extent the law permits.</p>

      <h2 style={h}>10. Privacy and cookies</h2>
      <p style={p}>Our <Link href="/privacy">Privacy Policy</Link> explains how we use personal information. Our <Link href="/cookies">Cookie Policy</Link> explains browser storage and analytics choices.</p>

      <h2 style={h}>11. Updates and applicable law</h2>
      <p style={p}>We may update these terms by publishing a new version on this page. The terms that apply to an order are those in force when you place it. These terms are intended to operate alongside the mandatory consumer protections that apply where you live; nothing here removes those protections.</p>
    </section>
  );
}
