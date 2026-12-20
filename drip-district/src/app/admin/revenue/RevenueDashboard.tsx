"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type RevenueOrder = {
  id: string;
  orderNumber: string;
  email: string;
  status: string;
  paidAt: string;
  totalPence: number;
  netRevenuePence: number;
  itemCount: number;
};

type RangeKey = "today" | "7d" | "30d" | "90d" | "12m" | "all";

const ranges: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
  { key: "12m", label: "12 months" },
  { key: "all", label: "All time" },
];

const currency = (pence: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 2,
  }).format(pence / 100);

const dateLabel = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", options).format(date);

function dayKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function startOfDay(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export default function RevenueDashboard({ orders }: { orders: RevenueOrder[] }) {
  const [range, setRange] = useState<RangeKey>("30d");

  const filteredOrders = useMemo(() => {
    const now = new Date();
    const start = startOfDay(now);
    if (range === "today") {
      return orders.filter((order) => new Date(order.paidAt) >= start);
    }
    if (range === "all") return orders;
    const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : 365;
    const cutoff = new Date(start);
    cutoff.setDate(cutoff.getDate() - (days - 1));
    return orders.filter((order) => new Date(order.paidAt) >= cutoff);
  }, [orders, range]);

  const summary = useMemo(() => {
    const revenue = filteredOrders.reduce((sum, order) => sum + order.netRevenuePence, 0);
    return {
      revenue,
      orders: filteredOrders.length,
      average: filteredOrders.length ? Math.round(revenue / filteredOrders.length) : 0,
      gross: filteredOrders.reduce((sum, order) => sum + order.totalPence, 0),
    };
  }, [filteredOrders]);

  const chartData = useMemo(() => {
    const today = startOfDay(new Date());
    const firstDate = new Date(today);
    if (range === "today") {
      // One point per hour keeps today's activity readable.
      const hourly = Array.from({ length: 24 }, (_, hour) => ({
        key: String(hour),
        label: String(hour).padStart(2, "0") + ":00",
        revenue: 0,
        count: 0,
      }));
      for (const order of filteredOrders) {
        const hour = new Date(order.paidAt).getHours();
        hourly[hour].revenue += order.netRevenuePence;
        hourly[hour].count += 1;
      }
      return hourly;
    }

    const days = range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : range === "12m" ? 365 : 0;
    if (range === "all") {
      const oldest = filteredOrders.reduce((min, order) => {
        const date = startOfDay(new Date(order.paidAt));
        return date < min ? date : min;
      }, today);
      firstDate.setTime(oldest.getTime());
    } else {
      firstDate.setDate(firstDate.getDate() - (days - 1));
    }

    const count = Math.max(1, Math.floor((today.getTime() - firstDate.getTime()) / 86400000) + 1);
    const points = Array.from({ length: count }, (_, index) => {
      const date = new Date(firstDate);
      date.setDate(firstDate.getDate() + index);
      return { key: dayKey(date), label: dateLabel(date, count > 90 ? { month: "short" } : { day: "numeric", month: "short" }), revenue: 0, count: 0 };
    });
    const byDay = new Map(points.map((point) => [point.key, point]));
    for (const order of filteredOrders) {
      const point = byDay.get(dayKey(new Date(order.paidAt)));
      if (point) {
        point.revenue += order.netRevenuePence;
        point.count += 1;
      }
    }
    return points;
  }, [filteredOrders, range]);

  const maxRevenue = Math.max(1, ...chartData.map((point) => point.revenue));
  const chartWidth = 1000;
  const chartHeight = 250;
  const chartPadding = { left: 8, right: 8, top: 14, bottom: 12 };
  const plotWidth = chartWidth - chartPadding.left - chartPadding.right;
  const plotHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const coordinates = chartData.map((point, index) => ({
    ...point,
    x: chartData.length === 1 ? chartWidth / 2 : chartPadding.left + (index / (chartData.length - 1)) * plotWidth,
    y: chartPadding.top + plotHeight - (point.revenue / maxRevenue) * plotHeight,
  }));
  const linePath = coordinates.map((point, index) => (index === 0 ? "M" : "L") + point.x + " " + point.y).join(" ");
  const areaPath = coordinates.length
    ? linePath + " L " + coordinates[coordinates.length - 1].x + " " + (chartHeight - chartPadding.bottom) + " L " + coordinates[0].x + " " + (chartHeight - chartPadding.bottom) + " Z"
    : "";

  const recentOrders = [...filteredOrders].sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()).slice(0, 8);
  const rangeLabel = ranges.find((item) => item.key === range)?.label ?? "30 days";

  return (
    <section className="section" style={{ maxWidth: 1440, margin: "0 auto" }}>
      <div className="eyebrow">DRIPPLUGZ / <Link href="/admin" style={{ color: "inherit", textDecoration: "none" }}>ADMIN</Link></div>
      <h1 className="section-heading" style={{ marginBottom: 8 }}>REVENUE</h1>
      <p className="muted" style={{ marginTop: 0 }}>Track sales, payment dates and store performance.</p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "28px 0 18px" }} aria-label="Revenue date range">
        {ranges.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setRange(item.key)}
            aria-pressed={range === item.key}
            style={{
              padding: "10px 15px",
              border: "1px solid " + (range === item.key ? "#fff" : "#444"),
              background: range === item.key ? "#f5f5f5" : "transparent",
              color: range === item.key ? "#080808" : "#eee",
              borderRadius: 4,
              fontWeight: 700,
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 18 }}>
        {[
          { label: "Net sales", value: currency(summary.revenue), note: rangeLabel },
          { label: "Paid orders", value: String(summary.orders), note: rangeLabel },
          { label: "Average order value", value: currency(summary.average), note: "Net sales ÷ paid orders" },
          { label: "Gross sales", value: currency(summary.gross), note: "Before recorded refunds" },
        ].map((metric) => (
          <div className="simple-card" key={metric.label} style={{ minHeight: 112 }}>
            <p className="muted" style={{ margin: "0 0 12px", fontSize: 13 }}>{metric.label}</p>
            <div style={{ fontSize: "clamp(24px, 3vw, 34px)", fontWeight: 800, letterSpacing: "-.04em" }}>{metric.value}</div>
            <p className="muted" style={{ margin: "8px 0 0", fontSize: 11 }}>{metric.note}</p>
          </div>
        ))}
      </div>

      <div className="simple-card" style={{ padding: "22px 20px 16px", marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start", flexWrap: "wrap" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20 }}>Sales over time</h2>
            <p className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>Net sales by {range === "today" ? "hour" : "day"} · {rangeLabel}</p>
          </div>
          <strong style={{ fontSize: 20 }}>{currency(summary.revenue)}</strong>
        </div>

        {filteredOrders.length === 0 ? (
          <div style={{ minHeight: 220, display: "grid", placeItems: "center", color: "#aaa", textAlign: "center" }}>
            No paid sales in this date range.
          </div>
        ) : (
          <>
            <div style={{ width: "100%", overflow: "hidden", marginTop: 24 }}>
              <svg viewBox="0 0 1000 250" role="img" aria-label={"Revenue chart showing " + currency(summary.revenue) + " net sales"} style={{ display: "block", width: "100%", height: "auto", overflow: "visible" }}>
                {[0, 1, 2, 3].map((line) => {
                  const y = chartPadding.top + (plotHeight / 3) * line;
                  return <line key={line} x1="0" x2="1000" y1={y} y2={y} stroke="#333" strokeDasharray="4 7" />;
                })}
                <path d={areaPath} fill="#fff" opacity=".09" />
                <path d={linePath} fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
                {coordinates.length <= 30 && coordinates.map((point) => (
                  <circle key={point.key} cx={point.x} cy={point.y} r="4" fill="#fff">
                    <title>{point.label}: {currency(point.revenue)} · {point.count} orders</title>
                  </circle>
                ))}
              </svg>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, color: "#999", fontSize: 11, marginTop: 4 }}>
              <span>{chartData[0]?.label}</span>
              <span>{chartData[Math.floor(chartData.length / 2)]?.label}</span>
              <span>{chartData[chartData.length - 1]?.label}</span>
            </div>
          </>
        )}
      </div>

      <div className="simple-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "20px 20px 14px", display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20 }}>Recent sales</h2>
            <p className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>Latest paid orders in this period</p>
          </div>
          <Link href="/admin/orders?filter=paid" style={{ fontSize: 12, fontWeight: 800, textDecoration: "underline" }}>View orders</Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="muted" style={{ padding: "0 20px 20px" }}>No paid orders yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 620, fontSize: 13 }}>
              <thead>
                <tr style={{ color: "#999", textAlign: "left", borderTop: "1px solid #333", borderBottom: "1px solid #333" }}>
                  {["Order", "Customer", "Date paid", "Status", "Net sales"].map((heading) => <th key={heading} style={{ padding: "13px 16px", fontWeight: 600 }}>{heading}</th>)}
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} style={{ borderBottom: "1px solid #292929" }}>
                    <td style={{ padding: "15px 16px", fontWeight: 800 }}>#{order.orderNumber}</td>
                    <td style={{ padding: "15px 16px" }}>{order.email}</td>
                    <td style={{ padding: "15px 16px", whiteSpace: "nowrap" }}>{dateLabel(new Date(order.paidAt), { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td style={{ padding: "15px 16px" }}>{order.status.replaceAll("_", " ")}</td>
                    <td style={{ padding: "15px 16px", fontWeight: 800 }}>{currency(order.netRevenuePence)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="muted" style={{ fontSize: 11, marginTop: 14 }}>Older orders use their order creation date because an exact payment timestamp was not stored at the time.</p>
    </section>
  );
}
