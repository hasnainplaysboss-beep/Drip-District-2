
import ContactForm from "./ContactForm";

export default function ContactPage() {
  return (
    <main className="section" style={{ padding: "60px 20px 90px" }}>
      <div
        style={{
          maxWidth: "650px",
          margin: "0 auto",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <p style={{ letterSpacing: "4px", fontSize: "12px" }}>
            DRIP PLUGZ
          </p>

          <h1 style={{ fontSize: "42px", fontWeight: 900 }}>
            CONTACT US
          </h1>

          <p className="muted">
            Have a question about an order or one of our products?
            Fill in the form below and our team will get back to you.
          </p>
        </div>

        <ContactForm />
      </div>
    </main>
  );
}
