"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const themes = [
  { value: "default", label: "Default", detail: "Clean original Drip Plugz look", icon: "◼" },
  { value: "christmas", label: "Christmas", detail: "Falling snow and Santa flying across the shop", icon: "🎄" },
  { value: "halloween", label: "Halloween", detail: "Floating bats, pumpkins and spooky accents", icon: "🎃" },
  { value: "valentines", label: "Valentine's Day", detail: "Floating hearts and romantic accents", icon: "❤️" },
  { value: "easter", label: "Easter", detail: "Bunnies, eggs and spring decorations", icon: "🐰" },
  { value: "summer", label: "Summer", detail: "Sunshine and bright floating sparkles", icon: "☀️" },
];

export default function StoreThemeControl({ initialTheme }: { initialTheme: string }) {
  const [theme, setTheme] = useState(initialTheme);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function saveTheme(nextTheme: string) {
    setTheme(nextTheme);
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/site-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: nextTheme }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update the storefront theme.");
      setMessage("Theme saved and now showing across the shop.");
      router.refresh();
    } catch (error) {
      setTheme(initialTheme);
      setMessage(error instanceof Error ? error.message : "Could not update the storefront theme.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section style={{ border: "1px solid #444", padding: "22px", margin: "28px 0", maxWidth: "900px" }}>
      <div className="eyebrow">STORE APPEARANCE</div>
      <h2 style={{ margin: "8px 0", fontSize: "22px" }}>STOREFRONT THEMES</h2>
      <p className="muted" style={{ margin: "0 0 18px" }}>Choose a seasonal look. The effect appears for every visitor across the whole shop. Choose Default to turn it off.</p>
      <div className="store-theme-grid">
        {themes.map((item) => (
          <button
            type="button"
            key={item.value}
            onClick={() => void saveTheme(item.value)}
            disabled={saving}
            aria-pressed={theme === item.value}
            className={`store-theme-option ${theme === item.value ? "selected" : ""}`}
          >
            <span className="store-theme-icon">{item.icon}</span>
            <strong>{item.label}</strong>
            <small>{item.detail}</small>
            {theme === item.value && <span className="store-theme-active">CURRENT THEME</span>}
          </button>
        ))}
      </div>
      {saving && <p className="muted" role="status">Saving theme…</p>}
      {message && <p className="muted" role="status">{message}</p>}
    </section>
  );
}
