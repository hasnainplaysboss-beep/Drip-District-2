import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import RevenueDashboard, { type RevenueOrder } from "./RevenueDashboard";

export const dynamic = "force-dynamic";

export default async function RevenuePage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const orders = await prisma.order.findMany({
    where: {
      status: {
        in: ["PAID", "PROCESSING", "SHIPPED", "DELIVERED", "PARTIALLY_REFUNDED", "REFUNDED"],
      },
    },
    include: {
      items: true,
      returnRequest: true,
    },
    orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
  });

  const revenueOrders: RevenueOrder[] = orders.map((order) => {
    const refundedPence =
      (order.cancellationRefundAmountPence ?? 0) +
      (order.returnRequest?.refundAmountPence ?? 0);
    const netRevenuePence =
      order.status === "REFUNDED"
        ? 0
        : Math.max(0, order.totalPence - refundedPence);

    return {
      id: order.id,
      orderNumber: order.orderNumber || order.id.slice(-8).toUpperCase(),
      email: order.email,
      status: order.status,
      paidAt: (order.paidAt ?? order.createdAt).toISOString(),
      totalPence: order.totalPence,
      netRevenuePence,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    };
  });

  return <RevenueDashboard orders={revenueOrders} />;
}
