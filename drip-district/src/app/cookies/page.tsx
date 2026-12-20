import Link from "next/link";

const h = { marginTop: 28, marginBottom: 10, fontSize: 20, fontWeight: 800 } as const;
const p = { lineHeight: 1.8, margin: "10px 0", color: "var(--muted, #666)" } as const;

export default function CookiesPage() {
  return (
    <section className="section" style={{ maxWidth: 900, margin: "0 auto", padding: "56px 22px 90px" }}>
      <div className="eyebrow">DRIP PLUGZ · WEBSITE SETTINGS</div>
      <h1 className="section-heading">COOKIE POLICY</h1>
      <p style={p}>Last updated: 20 December 2026</p>
      <p style={p}>This policy explains how Drip Plugz uses cookies and similar browser storage. Some storage is needed for the shop to work. Optional analytics are only enabled if you accept them.</p>

      <h2 style={h}>1. What are cookies and similar technologies?</h2>
      <p style={p}>Cookies are small files saved by a website in your browser. Similar technologies include local storage, which lets a website save a small amount of information on your device. They can help a site remember a session, protect a checkout or understand how visitors use a website.</p>

      <h2 style={h}>2. Essential storage</h2>
      <p style={p}>The store may use essential cookies or browser storage to support customer sign-in and sessions, keep shopping and checkout functions working, protect the store against misuse, and apply discount-code usage limits. These functions are necessary to provide the service you request. Blocking all browser storage may prevent some parts of the website from working properly.</p>

      <h2 style={h}>3. Optional analytics</h2>
      <p style={p}>If you select “Accept Analytics” in our consent notice, we save your choice in your browser and may create a random visitor identifier to measure general events such as product views and checkout activity. We use this information to understand and improve the store. If you reject analytics, the optional analytics tracker should not send those events.</p>
      <p style={p}>The current consent choice is stored in your browser using local storage under the key <code>dd_analytics_consent</code>; the optional visitor identifier uses <code>dd_visitor_id</code>. These are local-storage entries rather than traditional cookies.</p>

      <h2 style={h}>4. Payment and third-party services</h2>
      <p style={p}>When you continue to a payment provider, that provider may use its own cookies or similar technologies to secure and operate its payment service. Those technologies are controlled by the provider and are subject to its own privacy and cookie information. Product images and other website services may also be delivered by third-party providers.</p>

      <h2 style={h}>5. Managing your choice</h2>
      <p style={p}>You can accept or reject optional analytics in the consent notice shown on the site. You can change your choice at any time using the “Cookie settings” link in the website footer. You can also clear local storage and cookies through your browser settings, although doing so may sign you out or affect shopping features.</p>

      <h2 style={h}>6. Changes and contact</h2>
      <p style={p}>We may update this policy when our website technologies change. For questions, use our <Link href="/contact">Contact Us</Link> page. For details about personal information generally, read the <Link href="/privacy">Privacy Policy</Link>.</p>
    </section>
  );
}
