import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
function money(pence: number) { return "£" + (pence / 100).toFixed(2); }

export default async function AnalyticsPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [events, orders, orderItems] = await Promise.all([
    prisma.analyticsEvent.findMany({ where: { createdAt: { gte: since } }, select: { type: true, visitorId: true } }),
    prisma.order.findMany({ where: { createdAt: { gte: since }, status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } }, select: { totalPence: true } }),
    prisma.orderItem.findMany({ where: { order: { createdAt: { gte: since }, status: { in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] } } }, select: { productTitle: true, variantLabel: true, quantity: true } }),
  ]);
  const count = (type: string) => events.filter((event) => event.type === type).length;
  const visitors = new Set(events.map((event) => event.visitorId)).size;
  const revenue = orders.reduce((sum, order) => sum + order.totalPence, 0);
  const topProducts = new Map<string, number>();
  const sizes = new Map<string, number>();
  for (const item of orderItems) {
    topProducts.set(item.productTitle, (topProducts.get(item.productTitle) || 0) + item.quantity);
    const size = item.variantLabel.split("/").map((part) => part.trim()).find((part) => /^(xxs|xs|s|small|m|medium|l|large|xl|xxl|xxxl|one size|[0-9]+)$/i.test(part));
    if (size) sizes.set(size, (sizes.get(size) || 0) + item.quantity);
  }
  const rankedProducts = [...topProducts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const rankedSizes = [...sizes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const purchases = count("PURCHASE");
  const conversion = visitors ? purchases / visitors * 100 : 0;
  return <section className="section">
    <div className="eyebrow">DRIPPLUGZ / <Link href="/admin" style={{ color: "inherit", textDecoration: "none" }}>ADMIN</Link></div>
    <h1 className="section-heading">STORE ANALYTICS.</h1><p className="muted">Last 30 days · first-party store events and paid orders.</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 14, margin: "24px 0" }}>
      {[["Visitors", String(visitors)], ["Product views", String(count("PRODUCT_VIEW"))], ["Add to basket", String(count("ADD_TO_CART"))], ["Checkout starts", String(count("CHECKOUT_STARTED"))], ["Paid orders", String(orders.length)], ["Sales", money(revenue)], ["Conversion", conversion.toFixed(1) + "%"]].map(([label, value]) => <div className="simple-card" key={label}><p className="muted">{label}</p><h2>{value}</h2></div>)}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 18 }}>
      <div className="simple-card"><h2>Best sellers</h2>{rankedProducts.length ? rankedProducts.map(([name, quantity]) => <p key={name}>{name} <strong style={{ float: "right" }}>{quantity}</strong></p>) : <p className="muted">No paid product sales yet.</p>}</div>
      <div className="simple-card"><h2>Popular sizes</h2>{rankedSizes.length ? rankedSizes.map(([name, quantity]) => <p key={name}>{name} <strong style={{ float: "right" }}>{quantity}</strong></p>) : <p className="muted">Size sales will appear as orders come in.</p>}</div>
    </div>
    <p className="muted" style={{ fontSize: 12, marginTop: 18 }}>Conversion uses tracked browser visitors and paid orders, so it is directional when customers block browser storage.</p>
  </section>;
}
