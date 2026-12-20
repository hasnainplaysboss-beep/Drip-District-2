"use client";

import { useEffect } from "react";

export default function AnalyticsTracker({ type, productId }: { type: string; productId?: string }) {
  useEffect(() => {
    function track() {
      try {
        if (localStorage.getItem("dd_analytics_consent") !== "yes") return;
        let visitorId = localStorage.getItem("dd_visitor_id");
        if (!visitorId) { visitorId = crypto.randomUUID(); localStorage.setItem("dd_visitor_id", visitorId); }
        fetch("/api/analytics/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, visitorId, productId }), keepalive: true }).catch(() => {});
      } catch {}
    }
    track();
    window.addEventListener("dd-analytics-consent", track);
    return () => window.removeEventListener("dd-analytics-consent", track);
  }, [type, productId]);
  return null;
}
