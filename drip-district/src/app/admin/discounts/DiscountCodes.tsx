"use client";

import { useState } from "react";

type Code = { id: string; code: string; percentOff: number; amountOffPence: number | null; expiresAt: string | null; usageLimit: number | null; perCustomerLimit: number | null; usedCount: number; active: boolean; minSpendPence: number };

export default function DiscountCodes({ initialCodes }: { initialCodes: Code[] }) {
  const [codes, setCodes] = useState(initialCodes);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "amount">("percent");
  const [percentOff, setPercentOff] = useState("10");
  const [amountOff, setAmountOff] = useState("5");
  const [expiresAt, setExpiresAt] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [perCustomerLimit, setPerCustomerLimit] = useState("");
  const [minSpend, setMinSpend] = useState("0");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function createCode() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/discount-codes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, discountType, percentOff, amountOff, expiresAt, usageLimit, perCustomerLimit, minSpend }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create code.");
      setCodes((current) => [data, ...current]); setCode(""); setMessage("Discount code created.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not create code."); }
    finally { setBusy(false); }
  }

  async function toggle(item: Code) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/discount-codes", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, active: !item.active }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update code.");
      setCodes((current) => current.map((entry) => entry.id === item.id ? data : entry));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not update code."); }
    finally { setBusy(false); }
  }

  async function deleteCode(item: Code) {
    if (!window.confirm(`Delete discount code ${item.code}? Customers will no longer be able to use it. Existing orders will remain unchanged.`)) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/discount-codes", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete code.");
      setCodes((current) => current.filter((entry) => entry.id !== item.id));
      setMessage(`Discount code ${item.code} deleted.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not delete code."); }
    finally { setBusy(false); }
  }

  return <div style={{ display: "grid", gap: 24 }}>
    <div className="simple-card" style={{ display: "grid", gap: 12 }}>
      <h2 style={{ margin: 0 }}>Create discount code</h2>
      <label>Code<input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="WELCOME10" maxLength={40} /></label>
      <label>Discount type<select value={discountType} onChange={(e) => setDiscountType(e.target.value as "percent" | "amount")}><option value="percent">Percentage off</option><option value="amount">Fixed amount off</option></select></label>
      {discountType === "percent" ? <label>Percentage off<input type="number" min="1" max="90" value={percentOff} onChange={(e) => setPercentOff(e.target.value)} /></label> : <label>Amount off (£)<input type="number" min="0.01" step="0.01" value={amountOff} onChange={(e) => setAmountOff(e.target.value)} /></label>}
      <label>Minimum basket spend (£)<input type="number" min="0" step="0.01" value={minSpend} onChange={(e) => setMinSpend(e.target.value)} /></label>
      <label>Expiry date (optional)<input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} /></label>
      <label>Maximum total uses (optional)<input type="number" min="1" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} /></label>
      <label>Maximum uses per person (optional)<input type="number" min="1" value={perCustomerLimit} onChange={(e) => setPerCustomerLimit(e.target.value)} placeholder="For example, 1" /></label>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>The limit checks the browser cookie, checkout email and signed-in customer account. Clearing cookies or using another identity may still bypass it.</p>
      <button type="button" onClick={createCode} disabled={busy || !code.trim()}>{busy ? "Saving..." : "CREATE CODE"}</button>
      {message && <p role="status">{message}</p>}
    </div>
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650, textAlign: "left" }}>
        <thead><tr>{["CODE", "DISCOUNT", "TOTAL USES", "PER PERSON", "MINIMUM", "EXPIRES", "STATUS", "ACTION"].map((label) => <th key={label} style={{ padding: 12 }}>{label}</th>)}</tr></thead>
        <tbody>{codes.map((item) => <tr key={item.id} style={{ borderTop: "1px solid #333" }}>
          <td style={{ padding: 12, fontWeight: 800 }}>{item.code}</td><td style={{ padding: 12 }}>{item.amountOffPence ? "£" + (item.amountOffPence / 100).toFixed(2) + " off" : item.percentOff + "% off"}</td>
          <td style={{ padding: 12 }}>{item.usedCount}{item.usageLimit ? " / " + item.usageLimit : " / unlimited"}</td>
          <td style={{ padding: 12 }}>{item.perCustomerLimit ?? "Unlimited"}</td>
          <td style={{ padding: 12 }}>£{(item.minSpendPence / 100).toFixed(2)}</td><td style={{ padding: 12 }}>{item.expiresAt ? new Date(item.expiresAt).toLocaleDateString("en-GB") : "Never"}</td>
          <td style={{ padding: 12 }}>{item.active ? "ACTIVE" : "PAUSED"}</td><td style={{ padding: 12, display: "flex", gap: 8 }}><button type="button" disabled={busy} onClick={() => toggle(item)}>{item.active ? "Pause" : "Activate"}</button><button type="button" disabled={busy} onClick={() => deleteCode(item)} style={{ color: "#c33" }}>Delete</button></td>
        </tr>)}</tbody>
      </table>
      {!codes.length && <p className="muted">No discount codes created yet.</p>}
    </div>
  </div>;
}
