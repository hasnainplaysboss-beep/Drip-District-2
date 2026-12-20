"use client";

import { useState, type FormEvent } from "react";

type Result = { orderNumber: string; status: string; createdAt: string; trackingNumber: string | null; trackingCarrier: string | null; items: { productTitle: string; variantLabel: string; quantity: number }[] };

function carrierUrl(carrier: string, number: string) {
  const name = carrier.toLowerCase();
  if (name.includes("royal mail")) return "https://www.royalmail.com/track-your-item#/tracking-results/" + encodeURIComponent(number);
  if (name.includes("evri")) return "https://www.evri.com/track/parcel/" + encodeURIComponent(number);
  if (name.includes("dpd")) return "https://www.dpd.co.uk/apps/tracking/?reference=" + encodeURIComponent(number);
  return "";
}

export default function TrackOrderForm() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function lookup(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(""); setResult(null);
    try {
      const response = await fetch("/api/track-order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNumber, email }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to find order.");
      setResult(data);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to find order."); }
    finally { setBusy(false); }
  }

  const link = result?.trackingNumber && result.trackingCarrier ? carrierUrl(result.trackingCarrier, result.trackingNumber) : "";
  return <div style={{ maxWidth: 680, margin: "0 auto" }}>
    <form onSubmit={lookup} className="simple-card" style={{ display: "grid", gap: 14 }}>
      <label>Order number<input value={orderNumber} onChange={(e) => setOrderNumber(e.target.value.toUpperCase())} placeholder="DP-123456" required /></label>
      <label>Email used at checkout<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required /></label>
      <button type="submit" disabled={busy}>{busy ? "LOOKING UP..." : "TRACK ORDER"}</button>
      {message && <p role="alert">{message}</p>}
    </form>
    {result && <article className="simple-card" style={{ marginTop: 20 }}>
      <h2>ORDER {result.orderNumber}</h2><p><strong>Status:</strong> {result.status.replaceAll("_", " ")}</p>
      <p><strong>Placed:</strong> {new Date(result.createdAt).toLocaleString("en-GB")}</p>
      {result.items.map((item, index) => <p key={index}>{item.productTitle} — {item.variantLabel} × {item.quantity}</p>)}
      {result.trackingNumber && <p><strong>{result.trackingCarrier}:</strong> {result.trackingNumber}</p>}
      {link && <a href={link} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>OPEN CARRIER TRACKING</a>}
      {!result.trackingNumber && <p className="muted">Tracking details will appear here once your order has been dispatched.</p>}
    </article>}
  </div>;
}
