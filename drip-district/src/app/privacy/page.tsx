import Link from "next/link";

const headingStyle = { marginTop: 28, marginBottom: 10, fontSize: 20, fontWeight: 800 } as const;
const paragraphStyle = { lineHeight: 1.8, margin: "10px 0", color: "var(--muted, #666)" } as const;

export default function PrivacyPage() {
  return (
    <section className="section" style={{ maxWidth: 900, margin: "0 auto", padding: "56px 22px 90px" }}>
      <div className="eyebrow">DRIP PLUGZ · YOUR INFORMATION</div>
      <h1 className="section-heading">PRIVACY POLICY</h1>
      <p style={paragraphStyle}>Last updated: 20 December 2026</p>
      <p style={paragraphStyle}>This policy explains how Drip Plugz collects and uses personal information when you visit our website, create an account, contact us or place an order. We aim to collect only the information needed to run the store and provide customer support.</p>

      <h2 style={headingStyle}>1. Who we are and how to contact us</h2>
      <p style={paragraphStyle}>The website is operated under the trading name Drip Plugz. For privacy questions or requests about your personal information, use our <Link href="/contact">Contact Us</Link> form and select or explain that your enquiry is about privacy. Before this policy is treated as final, the store owner should add the full legal name of the business operator and its registered or principal business postal address here.</p>

      <h2 style={headingStyle}>2. Information we collect</h2>
      <p style={paragraphStyle}>Depending on how you use the store, we may collect your name, email address, telephone number, billing and delivery address, account details, order and return history, items purchased, product reviews and messages you send to us. We receive payment confirmation and transaction references from our payment provider; card details are handled by the payment provider rather than stored in our store database.</p>
      <p style={paragraphStyle}>When you browse, we may receive technical information such as your IP address, browser and device information, pages viewed and basic event information. If you choose to allow analytics, a random visitor identifier may be stored in your browser so we can understand general store usage. We also use a first-party device identifier to help apply discount-code usage limits and reduce misuse.</p>

      <h2 style={headingStyle}>3. How and why we use information</h2>
      <p style={paragraphStyle}>We use information to: process and deliver orders; take payment and prevent fraud; create and manage customer accounts; show order history and tracking; handle customer service, returns and refunds; administer discount codes; manage wishlists and reviews; maintain website security; and meet tax, accounting and other legal obligations.</p>
      <p style={paragraphStyle}>Where you have chosen to receive marketing, we may use your contact details to send relevant updates. You can withdraw marketing consent or unsubscribe at any time. Optional analytics are used only where you have accepted them through the site’s consent controls.</p>

      <h2 style={headingStyle}>4. Our reasons for using information</h2>
      <p style={paragraphStyle}>We rely on the appropriate lawful basis for each activity. This may include taking steps to enter into or perform a contract with you (such as fulfilling an order), complying with legal obligations (such as keeping financial records), our legitimate interests (such as securing the store and preventing discount abuse), and your consent (such as optional analytics or marketing where consent is required).</p>

      <h2 style={headingStyle}>5. Who we share information with</h2>
      <p style={paragraphStyle}>We share only the information needed with service providers that help operate the shop. These may include Stripe for payment processing; Vercel and related infrastructure providers for website hosting; Cloudinary for product images; Resend or another configured email provider for transactional messages; and delivery or tracking providers to fulfil orders. We may also disclose information where required by law or to protect our rights, customers and the store.</p>
      <p style={paragraphStyle}>These providers may process information in countries outside the UK. Where an international transfer takes place, the relevant provider and transfer safeguards should be checked against the services actually configured for the store. We do not sell customer personal information.</p>

      <h2 style={headingStyle}>6. How long we keep information</h2>
      <p style={paragraphStyle}>We keep personal information only for as long as reasonably necessary for the purpose it was collected, including to provide your account and order services, deal with queries, resolve disputes, prevent fraud and meet legal or accounting requirements. Financial and order records may need to be retained for the period required by tax and other laws. When information is no longer needed, we will delete it or securely anonymise it where appropriate.</p>

      <h2 style={headingStyle}>7. Your data protection rights</h2>
      <p style={paragraphStyle}>Depending on the circumstances, you may have the right to request access to your personal information, have inaccurate information corrected, request erasure or restriction, object to certain processing, request data portability, or withdraw consent where we rely on consent. These rights are not absolute and some information may need to be retained to meet legal obligations or establish, exercise or defend legal claims.</p>
      <p style={paragraphStyle}>To exercise a right, contact us through the <Link href="/contact">Contact Us</Link> page. You can also complain to the UK Information Commissioner’s Office (ICO) at <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noreferrer">ico.org.uk/make-a-complaint</a>.</p>

      <h2 style={headingStyle}>8. Children</h2>
      <p style={paragraphStyle}>Our store is intended for people who are able to make purchases under the laws that apply to them. If you believe a child has provided personal information without appropriate permission, contact us so we can review the request.</p>

      <h2 style={headingStyle}>9. Security and changes</h2>
      <p style={paragraphStyle}>We use reasonable technical and organisational measures to protect information, but no website or electronic transmission can be guaranteed completely secure. We may update this policy from time to time. The latest version will be published on this page with its updated date.</p>
      <p style={paragraphStyle}>For information about browser storage and analytics choices, read our <Link href="/cookies">Cookie Policy</Link>.</p>
    </section>
  );
}
