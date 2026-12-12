
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/customer-auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const user = await getCustomerSession();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to cancel an order." },
        { status: 401 }
      );
    }

    const secret = process.env.STRIPE_SECRET_KEY;

    if (!secret) {
      return NextResponse.json(
        { error: "Stripe is not configured." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const orderId = String(body.orderId || "").trim();

    if (!orderId) {
      return NextResponse.json(
        { error: "Order ID is required." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: user.id,
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    const oneHour = 60 * 60 * 1000;
    const age = Date.now() - order.createdAt.getTime();

    if (age < 0 || age > oneHour) {
      return NextResponse.json(
        { error: "The one-hour cancellation window has expired." },
        { status: 400 }
      );
    }

    if (!order.stripePaymentIntentId) {
      return NextResponse.json(
        { error: "This order has no confirmed Stripe payment." },
        { status: 400 }
      );
    }

    if (order.cancellationRefundId) {
      const stripe = new Stripe(secret);
      const existingRefund = await stripe.refunds.retrieve(
        order.cancellationRefundId
      );

      if (existingRefund.status === "succeeded") {
        await prisma.order.update({
          where: { id: order.id },
          data: { status: "REFUNDED" },
        });

        return NextResponse.json({
          success: true,
          message: "Your order has already been fully refunded.",
        });
      }

      return NextResponse.json(
        {
          error: "Your cancellation refund is already being processed.",
        },
        { status: 409 }
      );
    }

    const isRecovery =
      order.status === "CANCELLED" &&
      !order.cancellationRefundId;

    if (
      !isRecovery &&
      !["PAID", "PROCESSING"].includes(order.status)
    ) {
      return NextResponse.json(
        {
          error: "This order can no longer be cancelled.",
        },
        { status: 409 }
      );
    }

    const stripe = new Stripe(secret);

    const paymentIntent = await stripe.paymentIntents.retrieve(
      order.stripePaymentIntentId
    );

    if (
      paymentIntent.status !== "succeeded" ||
      paymentIntent.amount_received <= 0
    ) {
      return NextResponse.json(
        { error: "Stripe has not confirmed a successful payment." },
        { status: 400 }
      );
    }

    const previousRefunds = await stripe.refunds.list({
      payment_intent: order.stripePaymentIntentId,
      limit: 100,
    });

    const matchingRefund = previousRefunds.data.find(
      (refund) =>
        refund.metadata?.orderId === order.id &&
        refund.metadata?.reason === "customer_cancellation"
    );

    const otherRefund = previousRefunds.data.find(
      (refund) =>
        refund.status === "succeeded" ||
        refund.status === "pending"
    );

    if (otherRefund && !matchingRefund) {
      return NextResponse.json(
        {
          error: "A refund already exists for this payment. Please contact support.",
        },
        { status: 409 }
      );
    }

    const claimedAt = new Date();

    if (!isRecovery) {
      const claim = await prisma.order.updateMany({
        where: {
          id: order.id,
          userId: user.id,
          status: order.status,
          cancellationRefundId: null,
        },
        data: {
          status: "CANCELLED",
          cancelledAt: claimedAt,
        },
      });

      if (claim.count !== 1) {
        return NextResponse.json(
          { error: "This order has changed. Please refresh and try again." },
          { status: 409 }
        );
      }
    }

    let refund: Stripe.Refund;

    try {
      refund =
        matchingRefund ||
        (await stripe.refunds.create(
          {
            payment_intent: order.stripePaymentIntentId,
            metadata: {
              orderId: order.id,
              orderNumber: order.orderNumber || order.id,
              reason: "customer_cancellation",
            },
          },
          {
            idempotencyKey: `order-cancel-${order.id}`,
          }
        ));
    } catch (error) {
      if (!isRecovery) {
        await prisma.order.updateMany({
          where: {
            id: order.id,
            status: "CANCELLED",
            cancellationRefundId: null,
          },
          data: {
            status: order.status,
            cancelledAt: null,
          },
        });
      }

      throw error;
    }

    await prisma.order.update({
      where: { id: order.id },
      data: {
        cancellationRefundId: refund.id,
        cancellationRefundAmountPence: refund.amount,
        status:
          refund.status === "succeeded"
            ? "REFUNDED"
            : "CANCELLED",
      },
    });

    if (refund.status !== "succeeded") {
      return NextResponse.json(
        {
          success: true,
          message: "Your cancellation has been recorded. Your Stripe refund is still processing.",
        },
        { status: 202 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your order has been cancelled and fully refunded.",
    });
  } catch (error) {
    console.error("Customer cancellation error:", error);

    return NextResponse.json(
      { error: "Unable to cancel this order. Please try again or contact support." },
      { status: 500 }
    );
  }
}
