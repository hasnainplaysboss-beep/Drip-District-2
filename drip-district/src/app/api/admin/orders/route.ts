


import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import { OrderStatus } from "@prisma/client";

export const runtime = "nodejs";

const allowedStatuses: OrderStatus[] = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

export async function PATCH(req: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "You are not authorised." },
        { status: 401 }
      );
    }

    const body = await req.json();

    const orderId = String(body.orderId || "");
    const status = String(body.status || "");
    const trackingCarrier = String(body.trackingCarrier || "").trim();
    const trackingNumber = String(body.trackingNumber || "").trim();

    if (!orderId || !allowedStatuses.includes(status as OrderStatus)) {
      return NextResponse.json(
        {
          error:
            "Invalid order or status. Cancellations and refunds must use their dedicated processes.",
        },
        { status: 400 }
      );
    }

    if (trackingCarrier.length > 100 || trackingNumber.length > 200) {
      return NextResponse.json(
        { error: "Tracking details are too long." },
        { status: 400 }
      );
    }

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, status: true },
    });

    if (!existingOrder) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    if (
      ["CANCELLED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(
        existingOrder.status
      )
    ) {
      return NextResponse.json(
        { error: "This order can no longer be changed." },
        { status: 409 }
      );
    }

    if (
      existingOrder.status === "SHIPPED" &&
      status !== "SHIPPED" &&
      status !== "DELIVERED"
    ) {
      return NextResponse.json(
        { error: "A shipped order cannot move backwards." },
        { status: 409 }
      );
    }

    if (existingOrder.status === "DELIVERED" && status !== "DELIVERED") {
      return NextResponse.json(
        { error: "A delivered order cannot move backwards." },
        { status: 409 }
      );
    }

    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: status as OrderStatus,
        trackingCarrier: trackingCarrier || null,
        trackingNumber: trackingNumber || null,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Order update error:", error);

    return NextResponse.json(
      { error: "Unable to update this order." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "You are not authorised." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const orderId = String(body.orderId || "");

    if (!orderId) {
      return NextResponse.json(
        { error: "Order ID is required." },
        { status: 400 }
      );
    }

    const existingOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        returnRequest: true,
      },
    });

    if (!existingOrder) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    const hasPayment = Boolean(
      existingOrder.stripePaymentIntentId || existingOrder.stripeSessionId
    );

    const hasRefund =
      Boolean(existingOrder.cancellationRefundId) ||
      Boolean(existingOrder.returnRequest?.stripeRefundId);

    if (
      hasPayment ||
      hasRefund ||
      existingOrder.status !== "PENDING"
    ) {
      return NextResponse.json(
        {
          error:
            "This order cannot be deleted because it has payment history or is no longer pending.",
        },
        { status: 409 }
      );
    }

    await prisma.order.delete({
      where: { id: orderId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Order deletion error:", error);

    return NextResponse.json(
      { error: "Unable to delete this order." },
      { status: 500 }
    );
  }
}
