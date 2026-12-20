"use client";

import { useState } from "react";

export default function LaunchModeControl({ initialComingSoon, hasPreviewPassword }: { initialComingSoon: boolean; hasPreviewPassword: boolean }) {
  const [comingSoon, setComingSoon] = useState(initialComingSoon);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(hasPreviewPassword);
  const [savingPassword, setSavingPassword] = useState(false);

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

  async function savePassword(clear = false) {
    setSavingPassword(true);
    setError("");
    try {
      const response = await fetch("/api/admin/site-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clear ? { clearPreviewPassword: true } : { previewPassword: password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the preview password.");
      setPasswordSaved(Boolean(result.hasPreviewPassword));
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the preview password.");
    } finally {
      setSavingPassword(false);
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
      <div style={{ borderTop: "1px solid #444", marginTop: "22px", paddingTop: "20px" }}>
        <div className="eyebrow">PRIVATE SHOP PREVIEW</div>
        <p className="muted" style={{ margin: "8px 0 14px" }}>Set a password so you can browse the full shop while everyone else sees Coming Soon. Leave it blank to keep the current password.</p>
        <form onSubmit={(event) => { event.preventDefault(); void savePassword(); }} style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <input type="password" autoComplete="new-password" minLength={8} maxLength={200} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={passwordSaved ? "Enter a new password (8+ characters)" : "Set preview password (8+ characters)"} style={{ flex: "1 1 250px", minWidth: 0, padding: "12px", background: "#111", border: "1px solid #555", color: "#fff" }} />
          <button type="submit" disabled={savingPassword || password.length < 8} style={{ padding: "12px 16px", background: "#fff", color: "#000", border: 0, fontWeight: 800, cursor: savingPassword ? "wait" : "pointer", opacity: savingPassword || password.length < 8 ? .5 : 1 }}>{savingPassword ? "SAVING..." : "SAVE PASSWORD"}</button>
        </form>
        {passwordSaved && <button type="button" onClick={() => void savePassword(true)} disabled={savingPassword} style={{ marginTop: "12px", padding: "9px 0", background: "transparent", border: 0, color: "#bbb", textDecoration: "underline", cursor: "pointer" }}>Remove preview password</button>}
        <p className="muted" style={{ fontSize: "12px", marginBottom: 0 }}>{passwordSaved ? "A preview password is set." : "No preview password is set yet."}</p>
      </div>
      {error && <p role="alert" style={{ color: "#ff7777", marginBottom: 0 }}>{error}</p>}
    </section>
  );
}
