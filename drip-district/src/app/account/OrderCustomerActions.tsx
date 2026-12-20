
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  orderId: string;
  status: string;
  createdAt: string;
  returnRequest: {
    status: string;
  } | null;
};

export default function OrderCustomerActions({
  orderId,
  status,
  createdAt,
  returnRequest,
}: Props) {
  const router = useRouter();

  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const age = Date.now() - new Date(createdAt).getTime();
  const withinOneHour = age >= 0 && age <= 60 * 60 * 1000;

  const canCancel =
    withinOneHour &&
    ["PAID", "PROCESSING"].includes(status);

  const canRequestReturn =
    status === "DELIVERED" &&
    !returnRequest;

  async function proceedToPay() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/account/orders/pay", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Unable to reopen payment.");
        router.refresh();
        return;
      }
      if (result.url) window.location.href = result.url;
      else setMessage("A payment link was not returned. Please restart checkout.");
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelOrder() {
    const confirmed = window.confirm(
      "Cancel this order? This will request a full refund of your original payment."
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/account/orders/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orderId }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Unable to cancel this order.");
        return;
      }

      setMessage(result.message || "Cancellation submitted.");
      router.refresh();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function requestReturn() {
    if (reason.trim().length < 10) {
      setMessage("Please explain your reason in at least 10 characters.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/account/orders/return", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          reason: reason.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "Unable to submit your return request.");
        return;
      }

      setReason("");
      setMessage(result.message || "Return request submitted.");
      router.refresh();
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        display: "grid",
        gap: "12px",
        marginTop: "18px",
        paddingTop: "16px",
        borderTop: "1px solid var(--border, #ddd)",
      }}
    >
      {canCancel && (
        <button
          type="button"
          onClick={cancelOrder}
          disabled={busy}
          style={{
            padding: "13px",
            fontWeight: 700,
            cursor: busy ? "not-allowed" : "pointer",
          }}
        >
          {busy ? "PLEASE WAIT..." : "CANCEL ORDER & GET FULL REFUND"}
        </button>
      )}

      {status === "PENDING" && (
        <div style={{ display: "grid", gap: 8 }}>
          <p className="muted">Your order is saved but payment has not been completed.</p>
          <button type="button" onClick={proceedToPay} disabled={busy} style={{ padding: 13, fontWeight: 700 }}>
            {busy ? "OPENING SECURE CHECKOUT..." : "PROCEED TO PAY"}
          </button>
        </div>
      )}

      {canRequestReturn && (
        <div style={{ display: "grid", gap: "10px" }}>
          <h4>REQUEST A RETURN / REFUND</h4>

          <p className="muted">
            Explain why you would like to return this order.
            Your request will be reviewed by our team.
            Approved returns receive an 85% refund of the original
            amount paid.
          </p>

          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Enter your reason for requesting a return..."
            rows={4}
            maxLength={2000}
            disabled={busy}
            style={{
              width: "100%",
              padding: "12px",
              boxSizing: "border-box",
            }}
          />

          <button
            type="button"
            onClick={requestReturn}
            disabled={busy}
          >
            {busy ? "SUBMITTING..." : "SUBMIT RETURN REQUEST"}
          </button>
        </div>
      )}

      {returnRequest && (
        <div>
          <h4>RETURN REQUEST STATUS</h4>
          <p>
            <strong>{returnRequest.status}</strong>
          </p>
          {returnRequest.status === "PENDING" && (
            <p className="muted">
              Your request is waiting for admin review.
            </p>
          )}
          {returnRequest.status === "PROCESSING" && (
            <p className="muted">
              Your refund is being processed by Stripe.
            </p>
          )}
          {returnRequest.status === "REJECTED" && (
            <p className="muted">
              Your return request was rejected.
            </p>
          )}
          {returnRequest.status === "REFUNDED" && (
            <p className="muted">
              Your return was approved and your refund was issued.
            </p>
          )}
        </div>
      )}

      {message && <p role="status">{message}</p>}
    </div>
  );
}
