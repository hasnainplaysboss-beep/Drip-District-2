import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LaunchModeControl from "./LaunchModeControl";

export const dynamic = "force-dynamic";

export default async function Admin() {
  if (!(await isAdmin())) redirect("/admin/login");
  const [setting, previewPassword, seasonalTheme, releaseAt, noticeMessage, noticeEnabled] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: "storeComingSoon" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storePreviewPasswordHash" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storeSeasonalTheme" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storeReleaseAt" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storeNoticeMessage" }, select: { value: true } }),
    prisma.siteSetting.findUnique({ where: { key: "storeNoticeEnabled" }, select: { value: true } }),
  ]);

  return (
    <section className="section">
      <div className="eyebrow">DRIP DISTRICT / CONTROL</div>
      <h1 className="section-heading">ADMIN DASHBOARD</h1>
      <LaunchModeControl initialComingSoon={setting?.value !== "false"} hasPreviewPassword={Boolean(previewPassword?.value)} initialTheme={seasonalTheme?.value ?? "none"} initialReleaseAt={releaseAt?.value ?? null} initialNoticeMessage={noticeMessage?.value ?? ""} initialNoticeEnabled={noticeEnabled?.value === "true"} />
      <div className="admin-grid">
        <Link href="/admin/customers">CUSTOMERS</Link>
        <Link href="/admin/revenue">REVENUE</Link>
        <Link href="/admin/orders">ORDERS</Link>
        <Link href="/admin/products">PRODUCTS</Link>
        <Link href="/admin/importer">IMPORTER</Link>
        <Link href="/admin/reviews">REVIEWS</Link>
        <Link href="/admin/discounts">DISCOUNT CODES</Link>
        <Link href="/admin/inventory">LOW STOCK</Link>
        <Link href="/admin/abandoned-carts">ABANDONED BASKETS</Link>
        <Link href="/admin/analytics">STORE ANALYTICS</Link>
      </div>
    </section>
  );
}
