export default function ComingSoon() {
  return (
    <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: "32px 20px", background: "#080808", color: "#fff", textAlign: "center", fontFamily: "Arial, Helvetica, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: "720px" }}>
        <div style={{ fontSize: "13px", letterSpacing: "0.42em", fontWeight: 700 }}>DRIP PLUGZ</div>
        <div style={{ width: "48px", height: "2px", background: "#fff", margin: "34px auto" }} />
        <p style={{ fontSize: "11px", letterSpacing: "0.35em", color: "#aaa", marginBottom: "18px" }}>SOMETHING NEW IS ON THE WAY</p>
        <h1 style={{ fontSize: "clamp(48px, 11vw, 100px)", lineHeight: 0.95, letterSpacing: "-0.065em", margin: 0, fontWeight: 900 }}>COMING<br />SOON.</h1>
        <p style={{ color: "#aaa", fontSize: "15px", lineHeight: 1.7, margin: "28px auto 0", maxWidth: "420px" }}>We’re getting the collection ready. The next drop is worth the wait.</p>
      </div>
    </main>
  );
}
