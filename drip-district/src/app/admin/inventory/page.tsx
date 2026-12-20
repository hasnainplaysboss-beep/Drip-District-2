import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import InventoryThreshold from "./InventoryThreshold";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const setting = await prisma.siteSetting.findUnique({ where: { key: "lowStockThreshold" } });
  const parsedThreshold = Number.parseInt(setting?.value ?? "5", 10);
  const threshold = Number.isFinite(parsedThreshold) ? Math.max(0, parsedThreshold) : 5;
  const variants = await prisma.productVariant.findMany({
    where: { active: true, stock: { lte: threshold } },
    include: { product: { select: { title: true } } },
    orderBy: [{ stock: "asc" }, { product: { title: "asc" } }],
  });
  return <section className="section">
    <div className="eyebrow">DRIPPLUGZ / <Link href="/admin" style={{ color: "inherit", textDecoration: "none" }}>ADMIN</Link></div>
    <h1 className="section-heading">LOW STOCK ALERTS.</h1>
    <p className="muted">Variants at or below your alert threshold. Stock is deducted after successful payment.</p>
    <InventoryThreshold initialValue={threshold} />
    {variants.length ? <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 620, textAlign: "left" }}>
        <thead><tr>{["PRODUCT", "SIZE", "COLOUR", "REGION", "STOCK"].map((heading) => <th key={heading} style={{ padding: 12 }}>{heading}</th>)}</tr></thead>
        <tbody>{variants.map((variant) => <tr key={variant.id} style={{ borderTop: "1px solid #333" }}>
          <td style={{ padding: 12 }}>{variant.product.title}</td><td style={{ padding: 12 }}>{variant.size || "One size"}</td><td style={{ padding: 12 }}>{variant.colour || "Default"}</td><td style={{ padding: 12 }}>{variant.deliveryRegion}</td>
          <td style={{ padding: 12, fontWeight: 800, color: variant.stock === 0 ? "#ff7777" : "#f0c36e" }}>{variant.stock}</td>
        </tr>)}</tbody>
      </table>
    </div> : <p>No variants are currently at or below {threshold} units.</p>}
  </section>;
}
