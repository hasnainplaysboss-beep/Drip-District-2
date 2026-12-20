import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DiscountCodes from "./DiscountCodes";

export const dynamic = "force-dynamic";

export default async function DiscountsPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const codes = await prisma.discountCode.findMany({ orderBy: { createdAt: "desc" } });
  return <section className="section">
    <div className="eyebrow">DRIPPLUGZ / <Link href="/admin" style={{ color: "inherit", textDecoration: "none" }}>ADMIN</Link></div>
    <h1 className="section-heading">DISCOUNT CODES</h1>
    <p className="muted">Create percentage or fixed discounts, set minimum spend, expiry dates, total usage limits and per-person limits.</p>
    <DiscountCodes initialCodes={codes.map((item) => ({ ...item, expiresAt: item.expiresAt?.toISOString() || null }))} />
  </section>;
}
