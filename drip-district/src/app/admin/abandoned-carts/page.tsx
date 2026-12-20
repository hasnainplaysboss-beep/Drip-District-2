import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AbandonedCartsPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const carts = await prisma.cartRecovery.findMany({ where: { recoveredAt: null }, orderBy: { updatedAt: "desc" }, take: 100 });
  return <section className="section">
    <div className="eyebrow">DRIPPLUGZ / <Link href="/admin" style={{ color: "inherit", textDecoration: "none" }}>ADMIN</Link></div>
    <h1 className="section-heading">ABANDONED BASKETS.</h1>
    <p className="muted">Baskets saved when a customer enters their email at checkout. Recovery emails are sent after a Stripe checkout session expires, when Resend is configured.</p>
    <div style={{ overflowX: "auto", marginTop: 24 }}>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600, textAlign: "left" }}>
        <thead><tr>{["EMAIL", "ITEMS", "LAST SAVED", "RECOVERY EMAIL"].map((heading) => <th key={heading} style={{ padding: 12 }}>{heading}</th>)}</tr></thead>
        <tbody>{carts.map((cart) => <tr key={cart.id} style={{ borderTop: "1px solid #333" }}>
          <td style={{ padding: 12 }}>{cart.email}</td><td style={{ padding: 12 }}>{Array.isArray(cart.items) ? cart.items.length : 0}</td>
          <td style={{ padding: 12 }}>{cart.updatedAt.toLocaleString("en-GB")}</td><td style={{ padding: 12 }}>{cart.sentAt ? "SENT" : "WAITING FOR CHECKOUT EXPIRY"}</td>
        </tr>)}</tbody>
      </table>
    </div>
    {!carts.length && <p>No abandoned baskets saved yet.</p>}
  </section>;
}
