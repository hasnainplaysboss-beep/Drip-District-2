"use client";

import { useState } from "react";

type ImportedProduct = {
  title: string;
  description: string;
  category: string;
  sizes: string[];
  colours: string[];
  images: string[];
  sourceUrl: string;
  notes: string[];
};

const fieldStyle: React.CSSProperties = {
  width: "100%", padding: 14, border: "1px solid #777",
  background: "#fff", color: "#111", fontSize: 16, boxSizing: "border-box",
};

export default function ImporterPage() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ImportedProduct | null>(null);

  async function analyse() {
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const response = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not read this product page.");
      setResult(data.product);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="section" style={{ maxWidth: 900 }}>
      <div className="eyebrow">DRIP PLUGZ / ADMIN</div>
      <h1 className="section-heading">PRODUCT IMPORTER</h1>
      <p className="muted">Paste a product link from 1688, Weidian or Taobao. The importer will try to read the listing and identify its product details, options and photos. Supplier sites may block automated access or hide variant data, so always review the result.</p>
      <div style={{ display: "grid", gap: 12, marginTop: 24 }}>
        <label style={{ display: "grid", gap: 8, fontWeight: 600 }}>
          PRODUCT LINK
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a 1688, Weidian or Taobao product URL" style={fieldStyle} />
        </label>
        <button type="button" disabled={loading || !url.trim()} onClick={analyse} className="outline-button" style={{ justifySelf: "start", opacity: loading || !url.trim() ? .55 : 1 }}>
          {loading ? "ANALYSING PRODUCT..." : "IMPORT PRODUCT DETAILS"}
        </button>
      </div>
      {error && <p role="alert" style={{ color: "#b42318", marginTop: 16 }}>{error}</p>}
      {result && (
        <div style={{ marginTop: 28, border: "1px solid #888", padding: 20, display: "grid", gap: 14 }}>
          <h2>{result.title}</h2>
          <p><strong>Suggested category:</strong> {result.category}</p>
          <p>{result.description}</p>
          <p><strong>Sizes:</strong> {result.sizes.join(", ") || "Not detected — check supplier listing"}</p>
          <p><strong>Colours:</strong> {result.colours.join(", ") || "Not detected — check supplier listing"}</p>
          <p><strong>Photos found:</strong> {result.images.length}</p>
          {result.notes.map((note) => <p key={note} className="muted">{note}</p>)}
          <p className="muted">This first pass analyses supplier page data only. It does not create or publish a product, generate replacement studio images, or guess missing options. Review the details before using them.</p>
          <button type="button" className="outline-button" onClick={() => navigator.clipboard.writeText(JSON.stringify(result, null, 2))}>COPY IMPORT DETAILS</button>
        </div>
      )}
    </section>
  );
}
