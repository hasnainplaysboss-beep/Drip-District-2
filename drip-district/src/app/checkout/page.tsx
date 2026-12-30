"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { formatGBP } from "@/lib/money";

type Region = "UK" | "CHINA" | "MIXED" | null;
type DeliveryOption = "STANDARD" | "NEXT_DAY";

declare global {
  interface Window {
    Stripe?: (key: string) => { initEmbeddedCheckout: (options: { fetchClientSecret: () => Promise<string> }) => Promise<{ mount: (selector: string) => void; destroy: () => void }> };
  }
}

export default function Checkout() {
  const { items, replace } = useCart();
  const [email, setEmail] = useState("");
  const [recoveryOptIn, setRecoveryOptIn] = useState(false);
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>("STANDARD");
  const [region, setRegion] = useState<Region>(null);
  const [loadingRegion, setLoadingRegion] = useState(true);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [discountCode, setDiscountCode] = useState("");
  const [discountPence, setDiscountPence] = useState(0);
  const [discountMessage, setDiscountMessage] = useState("");
  const [discountBusy, setDiscountBusy] = useState(false);
  const [visitorId, setVisitorId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [stripeError, setStripeError] = useState("");
  const embeddedCheckoutRef = useRef<{ mount: (selector: string) => void; destroy: () => void } | null>(null);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const freeStandardDelivery = subtotal >= 7500;
  const idsKey = items.map((item) => item.id).sort().join(",");
  const isChina = region === "CHINA";
  const isUK = region === "UK";
  const isMixed = region === "MIXED";
  const deliveryCost = isChina ? 0 : deliveryOption === "NEXT_DAY" ? 499 : freeStandardDelivery ? 0 : 399;
  const total = subtotal - discountPence + deliveryCost;

  useEffect(() => {
    function prepareAnalytics() {
      if (localStorage.getItem("dd_analytics_consent") !== "yes") { setVisitorId(""); return; }
      let id = localStorage.getItem("dd_visitor_id");
      if (!id) { id = crypto.randomUUID(); localStorage.setItem("dd_visitor_id", id); }
      setVisitorId(id);
    }
    prepareAnalytics();
    window.addEventListener("dd-analytics-consent", prepareAnalytics);
    const recoveryToken = new URLSearchParams(window.location.search).get("recovery");
    if (recoveryToken) {
      fetch("/api/cart/recovery?token=" + encodeURIComponent(recoveryToken))
        .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "That basket recovery link has expired."); return data; })
        .then((data) => { replace(data.items || []); window.history.replaceState({}, "", "/checkout"); })
        .catch((error) => setMessage(error instanceof Error ? error.message : "Unable to restore basket."));
    }
    return () => window.removeEventListener("dd-analytics-consent", prepareAnalytics);
  }, [replace]);

  useEffect(() => {
    let cancelled = false;
    async function detectRegion() {
      setLoadingRegion(true); setRegion(null);
      if (!idsKey) { setLoadingRegion(false); return; }
      try {
        const response = await fetch("/api/checkout/region", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ variantIds: idsKey.split(",") }) });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to detect delivery region.");
        if (!cancelled) setRegion(data.region);
      } catch (error) {
        if (!cancelled) setMessage(error instanceof Error ? error.message : "Unable to detect delivery region.");
      } finally { if (!cancelled) setLoadingRegion(false); }
    }
    detectRegion();
    return () => { cancelled = true; };
  }, [idsKey]);

  useEffect(() => {
    if (!recoveryOptIn || !email.includes("@") || !items.length) return;
    const timeout = window.setTimeout(() => {
      fetch("/api/cart/recovery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consented: true, items: items.map((item) => ({ variantId: item.id, quantity: item.quantity })) }) }).catch(() => {});
    }, 1200);
    return () => window.clearTimeout(timeout);
  }, [email, items, recoveryOptIn]);

  useEffect(() => {
    if (visitorId) fetch("/api/analytics/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "CHECKOUT_STARTED", visitorId }) }).catch(() => {});
  }, [visitorId]);


  useEffect(() => {
    if (!clientSecret) return;
    let cancelled = false;
    let checkout: { mount: (selector: string) => void; destroy: () => void } | null = null;
    async function mountEmbeddedCheckout() {
      try {
        if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) throw new Error("Card payments are not configured. Please contact the store.");
        if (!window.Stripe) {
          await new Promise<void>((resolve, reject) => {
            const existing = document.querySelector<HTMLScriptElement>("script[data-stripe-js]");
            if (existing) { existing.addEventListener("load", () => resolve(), { once: true }); existing.addEventListener("error", () => reject(new Error("Unable to load secure payment form.")), { once: true }); return; }
            const script = document.createElement("script"); script.src = "https://js.stripe.com/v3/"; script.async = true; script.dataset.stripeJs = "true";
            script.onload = () => resolve(); script.onerror = () => reject(new Error("Unable to load secure payment form.")); document.head.appendChild(script);
          });
        }
        if (cancelled || !window.Stripe) return;
        checkout = await window.Stripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY).initEmbeddedCheckout({ fetchClientSecret: async () => clientSecret });
        if (!cancelled) { embeddedCheckoutRef.current = checkout; checkout.mount("#dripplugz-embedded-checkout"); }
        else checkout.destroy();
      } catch (error) { if (!cancelled) setStripeError(error instanceof Error ? error.message : "Unable to load payment form."); }
    }
    mountEmbeddedCheckout();
    return () => { cancelled = true; checkout?.destroy(); embeddedCheckoutRef.current = null; };
  }, [clientSecret]);

  async function applyDiscount() {
    setDiscountBusy(true); setDiscountMessage("");
    try {
      const response = await fetch("/api/discount-codes/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: discountCode, subtotalPence: subtotal, email }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "That discount code cannot be used.");
      setDiscountPence(data.discountPence); setDiscountCode(data.code); setDiscountMessage("Discount applied.");
    } catch (error) {
      setDiscountPence(0); setDiscountMessage(error instanceof Error ? error.message : "Unable to apply code.");
    } finally { setDiscountBusy(false); }
  }

  async function pay() {
    setMessage("");
    if (!email.trim() || !email.includes("@")) { setMessage("Please enter a valid email address."); return; }
    if (!items.length) { setMessage("Your basket is empty."); return; }
    if (!isUK && !isChina) { setMessage("We couldn&apos;t confirm your delivery region."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, discountCode: discountPence > 0 ? discountCode : "", visitorId, deliveryOption: isChina ? "CHINA" : deliveryOption, items: items.map((item) => ({ variantId: item.id, quantity: item.quantity })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to start checkout.");
      if (data.clientSecret) setClientSecret(data.clientSecret);
      else throw new Error("Secure payment form could not be started.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Something went wrong."); setBusy(false); }
  }

  return <section className="section">
    <div className="page-intro"><div className="eyebrow">DRIP PLUGZ</div><h1>CHECKOUT</h1></div>
    <div className="simple-card" style={{ maxWidth: 700, margin: "0 auto" }}>
      <label htmlFor="checkout-email">Email address</label>
      <input id="checkout-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required style={{ width: "100%", margin: "12px 0 24px", padding: 12 }} />
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "0 0 22px", fontSize: 13 }}><input type="checkbox" checked={recoveryOptIn} onChange={(event) => setRecoveryOptIn(event.target.checked)} /><span>Email me one reminder if I leave items in my basket without completing checkout.</span></label>
      <h2>Discount code</h2>
      <div style={{ display: "flex", gap: 8, margin: "12px 0 20px" }}>
        <input value={discountCode} onChange={(event) => { setDiscountCode(event.target.value.toUpperCase()); setDiscountPence(0); setDiscountMessage(""); }} placeholder="Enter code" maxLength={40} style={{ flex: 1, minWidth: 0, padding: 12 }} />
        <button type="button" onClick={applyDiscount} disabled={discountBusy || !discountCode.trim()}>{discountBusy ? "Checking..." : "Apply"}</button>
      </div>
      {discountMessage && <p role="status">{discountMessage}</p>}
      <h2>Delivery method</h2>
      {loadingRegion && <p>Checking delivery region...</p>}
      {!loadingRegion && isChina && <div style={{ border: "1px solid #ccc", padding: 20, margin: "20px 0" }}><strong>China Shipping</strong><br /><small>Estimated delivery: 2–3 weeks</small><br /><strong style={{ display: "inline-block", marginTop: 8 }}>FREE</strong></div>}
      {!loadingRegion && isUK && <div style={{ display: "grid", gap: 12, margin: "20px 0" }}>
        <label style={{ display: "flex", gap: 12, alignItems: "flex-start", border: "1px solid #ccc", padding: 16, cursor: "pointer" }}><input type="radio" name="delivery" value="STANDARD" checked={deliveryOption === "STANDARD"} onChange={() => setDeliveryOption("STANDARD")} /><span><strong>UK Standard Delivery</strong><br /><small>2–5 working days</small><br /><small>{freeStandardDelivery ? "FREE on orders £75+" : "£3.99 · Free on orders £75+"}</small></span></label>
        <label style={{ display: "flex", gap: 12, alignItems: "flex-start", border: "1px solid #ccc", padding: 16, cursor: "pointer" }}><input type="radio" name="delivery" value="NEXT_DAY" checked={deliveryOption === "NEXT_DAY"} onChange={() => setDeliveryOption("NEXT_DAY")} /><span><strong>UK Next Day Delivery</strong><br /><small>Next working day</small><br /><small>£4.99</small></span></label>
      </div>}
      {!loadingRegion && isMixed && <p style={{ color: "#b91c1c", marginTop: 20 }}>Your basket contains UK and China delivery products. Please purchase them separately.</p>}
      {!loadingRegion && !region && !message && items.length > 0 && <p style={{ color: "#b91c1c", marginTop: 20 }}>We couldn&apos;t determine your delivery region.</p>}
      {!loadingRegion && (isUK || isChina) && <div style={{ borderTop: "1px solid #ccc", paddingTop: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}><span>Subtotal</span><span>{formatGBP(subtotal)}</span></div>
        {discountPence > 0 && <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, color: "#16834a" }}><span>Discount</span><span>-{formatGBP(discountPence)}</span></div>}
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}><span>Delivery</span><span>{deliveryCost === 0 ? "FREE" : formatGBP(deliveryCost)}</span></div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, fontWeight: "bold", borderTop: "1px solid #ccc", paddingTop: 16, marginTop: 16 }}><span>Total</span><span>{formatGBP(total)}</span></div>
      </div>}
      {message && <p style={{ color: "red", marginTop: 16 }}>{message}</p>}
      {!clientSecret && <button onClick={pay} disabled={busy || loadingRegion || (!isUK && !isChina) || !items.length} style={{ width: "100%", marginTop: 24 }}>{busy ? "Loading secure payment..." : "Proceed to payment"}</button>}
      {stripeError && <p role="alert" style={{ color: "red", marginTop: 16 }}>{stripeError}</p>}
      {clientSecret && <div style={{ marginTop: 24 }}><h2>Secure payment</h2><p className="muted">Your card details are entered securely below. You will stay on Drip Plugz.</p><div id="dripplugz-embedded-checkout" style={{ minHeight: 520, marginTop: 16 }} /></div>}
    </div>
  </section>;
}
