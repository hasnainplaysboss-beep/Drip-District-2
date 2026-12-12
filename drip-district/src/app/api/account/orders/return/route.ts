
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/customer-auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const user = await getCustomerSession();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to request a return." },
        { status: 401 }
      );
    }

    const body = await req.json();

    const orderId = String(body.orderId || "").trim();
    const reason = String(body.reason || "").trim();

    if (!orderId) {
      return NextResponse.json(
        { error: "Order ID is required." },
        { status: 400 }
      );
    }

    if (reason.length < 10 || reason.length > 2000) {
      return NextResponse.json(
        { error: "Please enter a reason between 10 and 2,000 characters." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: user.id,
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        cancellationRefundId: true,
        returnRequest: {
          select: {
            id: true,
            status: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    if (order.status !== "DELIVERED") {
      return NextResponse.json(
        { error: "Returns can only be requested for delivered orders." },
        { status: 400 }
      );
    }

    if (order.cancellationRefundId) {
      return NextResponse.json(
        { error: "This order has already been refunded." },
        { status: 409 }
      );
    }

    if (order.returnRequest) {
      return NextResponse.json(
        { error: "A return request already exists for this order." },
        { status: 409 }
      );
    }

    const returnRequest = await prisma.returnRequest.create({
      data: {
        orderId: order.id,
        reason,
        status: "PENDING",
      },
      select: {
        id: true,
        status: true,
        requestedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Your return request has been sent for admin review.",
      returnRequest,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A return request already exists for this order." },
        { status: 409 }
      );
    }

    console.error("Return request error:", error);

    return NextResponse.json(
      { error: "Unable to submit your return request. Please try again." },
      { status: 500 }
    );
  }
}
