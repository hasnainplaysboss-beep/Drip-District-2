"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RemoveWishlistItem({ productId }: { productId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/wishlist", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to remove item.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove item.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={remove} disabled={busy} style={{ border: 0, padding: 0, background: "none", color: "#bbb", textDecoration: "underline", cursor: "pointer" }}>
        {busy ? "Removing..." : "Remove from wishlist"}
      </button>
      {error && <p role="alert" style={{ color: "#f88", fontSize: "12px" }}>{error}</p>}
    </div>
  );
}
