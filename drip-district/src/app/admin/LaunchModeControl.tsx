"use client";

import { useState } from "react";

function toLocalDateTimeValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

const themes = [
  { value: "none", label: "No theme — normal shop" },
  { value: "christmas", label: "Christmas — falling snow + Santa sleigh" },
  { value: "eid-fitr", label: "Eid al-Fitr — crescent moon + golden lights" },
  { value: "eid-adha", label: "Eid al-Adha — crescent moon + golden lights" },
  { value: "ramadan", label: "Ramadan — moon + lantern glow" },
  { value: "diwali", label: "Diwali — diyas + glowing lights" },
  { value: "halloween", label: "Halloween — bats + spooky sparkle" },
  { value: "valentines", label: "Valentine’s Day — floating hearts" },
  { value: "easter", label: "Easter — spring flowers + chicks" },
  { value: "new-year", label: "New Year — golden fireworks sparkle" },
  { value: "bonfire", label: "Bonfire Night — rising sparks" },
  { value: "summer", label: "Summer — sunshine + flowers" },
  { value: "holi", label: "Holi — colourful celebration" },
  { value: "lunar-new-year", label: "Lunar New Year — lanterns" },
  { value: "black-friday", label: "Black Friday — gold sparkle" },
];

export default function LaunchModeControl({ initialComingSoon, hasPreviewPassword, initialTheme, initialReleaseAt, initialNoticeMessage, initialNoticeEnabled }: { initialComingSoon: boolean; hasPreviewPassword: boolean; initialTheme: string; initialReleaseAt: string | null; initialNoticeMessage: string; initialNoticeEnabled: boolean }) {
  const [comingSoon, setComingSoon] = useState(initialComingSoon);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(hasPreviewPassword);
  const [savingPassword, setSavingPassword] = useState(false);
  const [theme, setTheme] = useState(initialTheme);
  const [savingTheme, setSavingTheme] = useState(false);
  const [themeMessage, setThemeMessage] = useState("");
  const [releaseAt, setReleaseAt] = useState(() => toLocalDateTimeValue(initialReleaseAt));
  const [savingRelease, setSavingRelease] = useState(false);
  const [releaseMessage, setReleaseMessage] = useState("");
  const [noticeMessage, setNoticeMessage] = useState(initialNoticeMessage);
  const [noticeEnabled, setNoticeEnabled] = useState(initialNoticeEnabled);
  const [savingNotice, setSavingNotice] = useState(false);
  const [noticeStatus, setNoticeStatus] = useState("");

  async function saveNotice() {
    setSavingNotice(true); setNoticeStatus(""); setError("");
    try {
      const response = await fetch("/api/admin/site-mode", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storeNotice: { message: noticeMessage, enabled: noticeEnabled } }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the store notice.");
      setNoticeStatus(noticeEnabled && noticeMessage.trim() ? "Notice is live across the storefront." : "Store notice is switched off.");
    } catch (err) { setNoticeStatus(err instanceof Error ? err.message : "Could not save the store notice."); }
    finally { setSavingNotice(false); }
  }

  async function saveTheme(nextTheme: string) {
    setTheme(nextTheme);
    setSavingTheme(true);
    setThemeMessage("");
    setError("");
    try {
      const response = await fetch("/api/admin/site-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seasonalTheme: nextTheme }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the theme.");
      setThemeMessage(nextTheme === "none" ? "Seasonal effects are switched off." : "Theme saved. Refresh the shop to see the effect.");
    } catch (err) {
      setTheme(initialTheme);
      setError(err instanceof Error ? err.message : "Could not save the theme.");
    } finally {
      setSavingTheme(false);
    }
  }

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

  async function saveReleaseTime(clear = false) {
    setSavingRelease(true);
    setReleaseMessage("");
    setError("");
    try {
      const response = await fetch("/api/admin/site-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ releaseAt: clear || !releaseAt ? null : new Date(releaseAt).toISOString() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the release time.");
      if (clear) setReleaseAt("");
      setReleaseMessage(clear || !releaseAt ? "Countdown removed from the Coming Soon page." : "Release countdown saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the release time.");
    } finally {
      setSavingRelease(false);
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
        <div className="eyebrow">STOREWIDE NOTICE</div>
        <h3 style={{ margin: "8px 0" }}>Message shown when visitors open the shop</h3>
        <p className="muted" style={{ margin: "0 0 14px" }}>Write an announcement, promotion or important update. Visitors see it in a pop-up when they first open the shop in a browser session.</p>
        <textarea value={noticeMessage} onChange={(event) => setNoticeMessage(event.target.value)} maxLength={600} rows={4} placeholder="Write your store announcement..." style={{ width: "100%", maxWidth: "620px", display: "block", padding: "13px", color: "#111", background: "#fff", border: "1px solid #777", resize: "vertical" }} />
        <label style={{ display: "flex", gap: "10px", alignItems: "center", margin: "14px 0" }}><input type="checkbox" checked={noticeEnabled} onChange={(event) => setNoticeEnabled(event.target.checked)} /> Show notice to visitors</label>
        <button type="button" onClick={() => void saveNotice()} disabled={savingNotice || (noticeEnabled && !noticeMessage.trim())} style={{ padding: "12px 18px", background: "#fff", color: "#000", border: 0, fontWeight: 800, opacity: savingNotice || (noticeEnabled && !noticeMessage.trim()) ? .5 : 1 }}>{savingNotice ? "SAVING..." : "SAVE STORE NOTICE"}</button>
        {noticeStatus && <p className="muted" role="status">{noticeStatus}</p>}
      </div>
      <div style={{ borderTop: "1px solid #444", marginTop: "22px", paddingTop: "20px" }}>
        <div className="eyebrow">SEASONAL STORE THEME</div>
        <h3 style={{ margin: "8px 0" }}>Choose what visitors see</h3>
        <p className="muted" style={{ margin: "0 0 14px" }}>Pick one theme to add subtle animated decorations across the shop. Choose No theme to turn them off.</p>
        <select value={theme} onChange={(event) => void saveTheme(event.target.value)} disabled={savingTheme} style={{ width: "100%", maxWidth: "520px", padding: "14px", color: "#111", background: "#fff", border: "1px solid #777", fontWeight: 700 }}>
          {themes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        {savingTheme && <p className="muted" role="status">Saving theme...</p>}
        {themeMessage && <p style={{ color: "#a8e6b0", fontSize: "13px" }} role="status">{themeMessage}</p>}
      </div>
      <div style={{ borderTop: "1px solid #444", marginTop: "22px", paddingTop: "20px" }}>
        <div className="eyebrow">RELEASE COUNTDOWN</div>
        <h3 style={{ margin: "8px 0" }}>Set your launch date and time</h3>
        <p className="muted" style={{ margin: "0 0 14px" }}>Visitors will see a live countdown on the Coming Soon page. The shop will not automatically launch when it reaches zero — switch Coming Soon off when you’re ready.</p>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
          <input aria-label="Release date and time" type="datetime-local" value={releaseAt} onChange={(event) => setReleaseAt(event.target.value)} style={{ flex: "1 1 230px", minWidth: 0, padding: "13px", color: "#111", background: "#fff", border: "1px solid #777" }} />
          <button type="button" onClick={() => void saveReleaseTime()} disabled={savingRelease || !releaseAt} style={{ padding: "13px 16px", background: "#fff", color: "#000", border: 0, fontWeight: 800, cursor: savingRelease ? "wait" : "pointer", opacity: savingRelease || !releaseAt ? .5 : 1 }}>{savingRelease ? "SAVING..." : "SAVE COUNTDOWN"}</button>
          <button type="button" onClick={() => void saveReleaseTime(true)} disabled={savingRelease || !initialReleaseAt && !releaseAt} style={{ padding: "13px 16px", background: "transparent", color: "#bbb", border: "1px solid #555", fontWeight: 700, cursor: savingRelease ? "wait" : "pointer", opacity: savingRelease || !initialReleaseAt && !releaseAt ? .5 : 1 }}>REMOVE</button>
        </div>
        {releaseMessage && <p className="muted" role="status">{releaseMessage}</p>}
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
