"use client";

import { useEffect, useState } from "react";

export default function AnalyticsConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(localStorage.getItem("dd_analytics_consent") === null);
    const openSettings = () => setVisible(true);
    window.addEventListener("dd-open-cookie-settings", openSettings);
    return () => window.removeEventListener("dd-open-cookie-settings", openSettings);
  }, []);

  function choose(value: "yes" | "no") {
    localStorage.setItem("dd_analytics_consent", value);
    setVisible(false);
    window.dispatchEvent(new Event("dd-analytics-consent"));
  }

  if (!visible) return null;

  return (
    <aside role="dialog" aria-label="Analytics preferences" aria-modal="false" style={{ position: "fixed", zIndex: 1500, left: 16, right: 16, bottom: 16, maxWidth: 620, margin: "0 auto", padding: 18, background: "#111", color: "#fff", border: "1px solid #555", boxShadow: "0 8px 30px rgba(0,0,0,.35)" }}>
      <strong>Cookie &amp; analytics settings</strong>
      <p style={{ fontSize: 13, margin: "8px 0 14px", color: "#ddd" }}>Essential storage keeps the shop working. Optional anonymous analytics help us understand product views, baskets and checkouts. You can accept or reject optional analytics; your choice does not affect shopping.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button type="button" onClick={() => choose("yes")}>ACCEPT ANALYTICS</button>
        <button type="button" onClick={() => choose("no")}>REJECT ANALYTICS</button>
      </div>
    </aside>
  );
}
