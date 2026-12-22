"use client";

import { useEffect, useState } from "react";

export default function StoreNotice({ message }: { message: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const key = "dd-store-notice-dismissed:" + message;
    if (sessionStorage.getItem(key) !== "yes") setVisible(true);
  }, [message]);
  if (!visible) return null;
  function dismiss() {
    sessionStorage.setItem("dd-store-notice-dismissed:" + message, "yes");
    setVisible(false);
  }
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="store-notice-title" style={{ position: "fixed", inset: 0, zIndex: 100000, background: "rgba(0,0,0,.78)", display: "grid", placeItems: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 480, background: "#101010", color: "#fff", border: "1px solid #555", padding: "30px 24px", textAlign: "center", boxShadow: "0 20px 70px rgba(0,0,0,.5)" }}>
        <p className="eyebrow">DRIP PLUGZ · NOTICE</p>
        <h2 id="store-notice-title" style={{ margin: "12px 0 18px", fontSize: 24 }}>A MESSAGE FROM US</h2>
        <p style={{ color: "#ddd", lineHeight: 1.7, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{message}</p>
        <button type="button" onClick={dismiss} style={{ marginTop: 24, width: "100%", padding: 14, border: 0, background: "#fff", color: "#000", fontWeight: 800, cursor: "pointer" }}>CONTINUE SHOPPING</button>
      </div>
    </div>
  );
}
