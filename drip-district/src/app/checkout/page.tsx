"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { formatGBP } from "@/lib/money";

type Region = "UK" | "CHINA" | "MIXED" | null;
type DeliveryOption = "STANDARD" | "NEXT_DAY";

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
  const [discountDeviceId, setDiscountDeviceId] = useState("");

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
    let deviceId = localStorage.getItem("dd_discount_device_id");
    if (!deviceId) { deviceId = crypto.randomUUID(); localStorage.setItem("dd_discount_device_id", deviceId); }
    setDiscountDeviceId(deviceId);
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

  async function applyDiscount() {
    if (!discountDeviceId) { setDiscountMessage("Preparing device check. Please try again."); return; }
    setDiscountBusy(true); setDiscountMessage("");
    try {
      const response = await fetch("/api/discount-codes/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: discountCode, subtotalPence: subtotal, deviceId: discountDeviceId }) });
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
        body: JSON.stringify({ email, discountCode: discountPence > 0 ? discountCode : "", visitorId, deviceId: discountDeviceId, deliveryOption: isChina ? "CHINA" : deliveryOption, items: items.map((item) => ({ variantId: item.id, quantity: item.quantity })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to start checkout.");
      if (data.url) window.location.href = data.url;
      else throw new Error("Checkout link was not returned.");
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
      <button onClick={pay} disabled={busy || loadingRegion || (!isUK && !isChina) || !items.length} style={{ width: "100%", marginTop: 24 }}>{busy ? "Redirecting..." : "Proceed to payment"}</button>
    </div>
  </section>;
}
