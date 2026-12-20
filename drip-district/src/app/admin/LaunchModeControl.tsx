"use client";

import { useState } from "react";

export default function LaunchModeControl({ initialComingSoon }: { initialComingSoon: boolean }) {
  const [comingSoon, setComingSoon] = useState(initialComingSoon);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function toggleMode() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/site-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comingSoon: !comingSoon }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update the store mode.");
      setComingSoon(result.comingSoon);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the store mode.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section style={{ border: "1px solid #444", padding: "22px", margin: "28px 0", maxWidth: "720px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "20px", flexWrap: "wrap" }}>
        <div>
          <div className="eyebrow">STORE VISIBILITY</div>
          <h2 style={{ margin: "8px 0", fontSize: "22px" }}>{comingSoon ? "COMING SOON MODE IS ON" : "YOUR SHOP IS LIVE"}</h2>
          <p className="muted" style={{ margin: 0 }}>{comingSoon ? "Visitors see the Coming Soon page. Your admin dashboard stays available." : "Visitors can browse your shop and products."}</p>
        </div>
        <button type="button" onClick={toggleMode} disabled={saving} style={{ border: "1px solid #fff", background: comingSoon ? "#fff" : "transparent", color: comingSoon ? "#000" : "#fff", padding: "13px 18px", fontWeight: 800, cursor: saving ? "wait" : "pointer", opacity: saving ? 0.6 : 1 }}>
          {saving ? "SAVING..." : comingSoon ? "LAUNCH SHOP" : "ENABLE COMING SOON"}
        </button>
      </div>
      {error && <p role="alert" style={{ color: "#ff7777", marginBottom: 0 }}>{error}</p>}
    </section>
  );
}
