"use client";

import { useState } from "react";

export default function InventoryThreshold({ initialValue }: { initialValue: number }) {
  const [value, setValue] = useState(String(initialValue));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/inventory/threshold", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ threshold: Number(value) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save threshold.");
      setMessage("Low-stock threshold saved.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save threshold."); }
    finally { setBusy(false); }
  }
  return <div className="simple-card" style={{ display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap", margin: "22px 0" }}>
    <label>Alert when stock is at or below<input type="number" min="0" max="100" value={value} onChange={(e) => setValue(e.target.value)} style={{ display: "block", padding: 10, marginTop: 6, width: 120 }} /></label>
    <button type="button" onClick={save} disabled={busy}>{busy ? "Saving..." : "SAVE THRESHOLD"}</button>{message && <p role="status">{message}</p>}
  </div>;
}
