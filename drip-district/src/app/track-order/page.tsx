import TrackOrderForm from "./TrackOrderForm";

export default function TrackOrderPage() {
  return <section className="section">
    <div className="eyebrow">DRIP PLUGZ / DELIVERY</div><h1 className="section-heading">TRACK YOUR ORDER.</h1>
    <p className="muted" style={{ marginBottom: 24 }}>Use your order number and checkout email to see the latest status and delivery tracking.</p>
    <TrackOrderForm />
  </section>;
}
