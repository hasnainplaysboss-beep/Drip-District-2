"use client";

import { FormEvent, useEffect, useState } from "react";

function Countdown({ releaseAt }: { releaseAt: string }) {
  const [remaining, setRemaining] = useState(() => Math.max(0, new Date(releaseAt).getTime() - Date.now()));

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, new Date(releaseAt).getTime() - Date.now()));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [releaseAt]);

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const units = [
    { label: "DAYS", value: days },
    { label: "HOURS", value: hours },
    { label: "MINUTES", value: minutes },
    { label: "SECONDS", value: seconds },
  ];

  return (
    <div aria-label={remaining > 0 ? "Time until release" : "Release time reached"} style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "10px", maxWidth: "520px", margin: "0 auto" }}>
      {units.map((unit) => (
        <div key={unit.label} style={{ border: "1px solid #333", background: "#101010", padding: "16px 8px" }}>
          <div style={{ fontSize: "clamp(25px, 6vw, 42px)", fontWeight: 900, letterSpacing: "-.05em", fontVariantNumeric: "tabular-nums" }}>{String(unit.value).padStart(2, "0")}</div>
          <div style={{ marginTop: "6px", color: "#999", fontSize: "9px", letterSpacing: ".16em" }}>{unit.label}</div>
        </div>
      ))}
    </div>
  );
}

export default function ComingSoon({ releaseAt }: { releaseAt?: string | null }) {
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/preview-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not unlock the preview.");
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unlock the preview.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: "32px 20px", background: "#080808", color: "#fff", textAlign: "center", fontFamily: "Arial, Helvetica, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: "720px" }}>
        <div style={{ fontSize: "13px", letterSpacing: "0.42em", fontWeight: 700 }}>DRIP PLUGZ</div>
        <div style={{ width: "48px", height: "2px", background: "#fff", margin: "34px auto" }} />
        <p style={{ fontSize: "11px", letterSpacing: "0.35em", color: "#aaa", marginBottom: "18px" }}>SOMETHING NEW IS ON THE WAY</p>
        <h1 style={{ fontSize: "clamp(48px, 11vw, 100px)", lineHeight: 0.95, letterSpacing: "-0.065em", margin: 0, fontWeight: 900 }}>COMING<br />SOON.</h1>
        <p style={{ color: "#aaa", fontSize: "15px", lineHeight: 1.7, margin: "28px auto 0", maxWidth: "420px" }}>We’re getting the collection ready. The next drop is worth the wait.</p>
        {releaseAt && Number.isFinite(new Date(releaseAt).getTime()) && (
          <div style={{ marginTop: "34px" }}>
            <p style={{ fontSize: "10px", letterSpacing: ".3em", color: "#aaa", marginBottom: "14px" }}>THE DROP GOES LIVE IN</p>
            <Countdown releaseAt={releaseAt} />
          </div>
        )}
        <div style={{ marginTop: "42px" }}>
          {!showPassword ? (
            <button type="button" onClick={() => setShowPassword(true)} style={{ background: "transparent", border: "1px solid #555", color: "#aaa", padding: "10px 16px", fontSize: "11px", letterSpacing: ".12em", cursor: "pointer" }}>PRIVATE PREVIEW</button>
          ) : (
            <form onSubmit={unlock} style={{ display: "flex", gap: "8px", maxWidth: "390px", margin: "0 auto", flexWrap: "wrap" }}>
              <input aria-label="Preview password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter preview password" required style={{ flex: "1 1 190px", minWidth: 0, padding: "13px", background: "#151515", border: "1px solid #555", color: "#fff" }} />
              <button type="submit" disabled={loading} style={{ padding: "13px 18px", background: "#fff", color: "#000", border: 0, fontWeight: 800, cursor: loading ? "wait" : "pointer" }}>{loading ? "CHECKING..." : "UNLOCK"}</button>
            </form>
          )}
          {error && <p role="alert" style={{ color: "#ff7777", fontSize: "12px", marginTop: "12px" }}>{error}</p>}
        </div>
      </div>
    </main>
  );
}
