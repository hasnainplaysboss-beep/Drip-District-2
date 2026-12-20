"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";

export default function WishlistButton({ productId, productTitle }: { productId: string; productTitle: string }) {
  const [saved, setSaved] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/account/wishlist?productId=${encodeURIComponent(productId)}`)
      .then(async (response) => {
        if (response.status === 401) {
          if (active) setNeedsLogin(true);
          return;
        }
        if (response.ok) {
          const data = await response.json();
          if (active) setSaved(Boolean(data.saved));
        }
      })
      .catch(() => {})
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [productId]);

  async function toggleWishlist() {
    if (needsLogin) {
      window.location.href = `/login?redirect=${encodeURIComponent("/wishlist")}`;
      return;
    }
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/account/wishlist", {
        method: saved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await response.json();
      if (response.status === 401) {
        window.location.href = `/login?redirect=${encodeURIComponent("/wishlist")}`;
        return;
      }
      if (!response.ok) throw new Error(data.error || "Unable to update wishlist.");
      setSaved(Boolean(data.saved));
      setMessage(data.saved ? "Saved to your wishlist." : "Removed from your wishlist.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ margin: "18px 0" }}>
      <button
        type="button"
        onClick={toggleWishlist}
        disabled={checking || busy}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${productTitle} from wishlist` : `Save ${productTitle} to wishlist`}
        style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "9px", minHeight: "44px", padding: "10px 16px", border: "1px solid #777", background: "transparent", color: "#fff", cursor: checking || busy ? "wait" : "pointer", opacity: checking || busy ? 0.65 : 1 }}
      >
        <Heart size={17} fill={saved ? "currentColor" : "none"} />
        {checking ? "CHECKING..." : saved ? "SAVED TO WISHLIST" : "ADD TO WISHLIST"}
      </button>
      {needsLogin && <p style={{ marginTop: "8px", color: "#bbb", fontSize: "13px" }}><Link href="/login?redirect=%2Fwishlist" style={{ textDecoration: "underline" }}>Sign in</Link> to save this product to your wishlist.</p>}
      {message && <p role="status" style={{ marginTop: "8px", color: "#bbb", fontSize: "13px" }}>{message}</p>}
    </div>
  );
}
