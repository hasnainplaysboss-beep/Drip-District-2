
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  requestId: string;
};

export default function ReturnRequestActions({ requestId }: Props) {
  const router = useRouter();
  const [adminNote, setAdminNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function decide(action: "APPROVE" | "REJECT") {
    const confirmed = window.confirm(
      action === "APPROVE"
        ? "Approve this return and issue an 85% Stripe refund?"
        : "Reject this return request?"
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/orders/returns", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requestId,
          action,
          adminNote,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Unable to process request.");
        return;
      }

      setMessage(result.message || "Request updated.");
      router.refresh();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "12px", marginTop: "16px" }}>
      <label>
        Admin note (optional)
        <textarea
          value={adminNote}
          onChange={(event) => setAdminNote(event.target.value)}
          maxLength={2000}
          rows={3}
          disabled={busy}
          placeholder="Add an internal note..."
          style={{
            display: "block",
            width: "100%",
            padding: "10px",
            marginTop: "6px",
          }}
        />
      </label>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={() => decide("APPROVE")}
          disabled={busy}
        >
          {busy ? "PLEASE WAIT..." : "APPROVE & REFUND 85%"}
        </button>

        <button
          type="button"
          onClick={() => decide("REJECT")}
          disabled={busy}
          style={{
            background: "#8b1e1e",
            color: "white",
            border: "none",
            padding: "12px 16px",
            borderRadius: "5px",
          }}
        >
          REJECT REQUEST
        </button>
      </div>

      {message && <p role="status">{message}</p>}
    </div>
  );
}
