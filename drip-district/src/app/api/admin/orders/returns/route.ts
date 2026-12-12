
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "You are not authorised." },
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

    const requestId = String(body.requestId || "").trim();
    const action = String(body.action || "").trim();
    const adminNote = String(body.adminNote || "").trim();

    if (!requestId || !["APPROVE", "REJECT"].includes(action)) {
      return NextResponse.json(
        { error: "A valid request and action are required." },
        { status: 400 }
      );
    }

    if (adminNote.length > 2000) {
      return NextResponse.json(
        { error: "Admin note is too long." },
        { status: 400 }
      );
    }

    const returnRequest = await prisma.returnRequest.findUnique({
      where: { id: requestId },
      include: {
        order: true,
      },
    });

    if (!returnRequest) {
      return NextResponse.json(
        { error: "Return request not found." },
        { status: 404 }
      );
    }

    if (returnRequest.status !== "PENDING") {
      return NextResponse.json(
        { error: "This return request has already been reviewed or is being processed." },
        { status: 409 }
      );
    }

    if (action === "REJECT") {
      const rejected = await prisma.returnRequest.updateMany({
        where: {
          id: requestId,
          status: "PENDING",
        },
        data: {
          status: "REJECTED",
          adminNote: adminNote || null,
          reviewedAt: new Date(),
        },
      });

      if (rejected.count !== 1) {
        return NextResponse.json(
          { error: "This request has already been handled." },
          { status: 409 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Return request rejected.",
      });
    }

    const order = returnRequest.order;

    if (order.status !== "DELIVERED") {
      return NextResponse.json(
        { error: "Only delivered orders can be approved for a return refund." },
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
      return NextResponse.json(
        { error: "This order has already received a cancellation refund." },
        { status: 409 }
      );
    }

    const claimed = await prisma.returnRequest.updateMany({
      where: {
        id: requestId,
        status: "PENDING",
      },
      data: {
        status: "PROCESSING",
        adminNote: adminNote || null,
      },
    });

    if (claimed.count !== 1) {
      return NextResponse.json(
        { error: "This request is already being handled." },
        { status: 409 }
      );
    }

    const stripe = new Stripe(secret);

    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(
        order.stripePaymentIntentId
      );

      if (
        paymentIntent.status !== "succeeded" ||
        paymentIntent.amount_received <= 0
      ) {
        throw new Error("Stripe has not confirmed a successful payment.");
      }

      const previousRefunds = await stripe.refunds.list({
        payment_intent: order.stripePaymentIntentId,
        limit: 100,
      });

      const existingRefund = previousRefunds.data.find(
        (refund) =>
          refund.status === "succeeded" ||
          refund.status === "pending"
      );

      if (existingRefund) {
        throw new Error(
          "A refund already exists for this payment. Manual review is required."
        );
      }

      const refundAmount = Math.floor(
        paymentIntent.amount_received * 0.85
      );

      if (refundAmount <= 0) {
        throw new Error("The calculated refund amount is invalid.");
      }

      const refund = await stripe.refunds.create(
        {
          payment_intent: order.stripePaymentIntentId,
          amount: refundAmount,
          metadata: {
            orderId: order.id,
            orderNumber: order.orderNumber || order.id,
            returnRequestId: returnRequest.id,
            reason: "approved_customer_return_85_percent",
          },
        },
        {
          idempotencyKey: `return-refund-85-${returnRequest.id}`,
        }
      );

      if (refund.status === "failed" || refund.status === "canceled") {
        throw new Error("Stripe did not complete the refund.");
      }

      if (refund.status === "succeeded") {
        await prisma.$transaction([
          prisma.returnRequest.update({
            where: { id: requestId },
            data: {
              status: "REFUNDED",
              refundAmountPence: refund.amount,
              stripeRefundId: refund.id,
              reviewedAt: new Date(),
            },
          }),
          prisma.order.update({
            where: { id: order.id },
            data: {
              status: "PARTIALLY_REFUNDED",
            },
          }),
        ]);

        return NextResponse.json({
          success: true,
          message: "Return approved. The 85% Stripe refund was successful.",
          refundAmountPence: refund.amount,
        });
      }

      await prisma.returnRequest.update({
        where: { id: requestId },
        data: {
          refundAmountPence: refund.amount,
          stripeRefundId: refund.id,
          status: "PROCESSING",
          reviewedAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        message: "Return approved. Stripe is still processing the refund.",
        refundAmountPence: refund.amount,
      }, { status: 202 });
    } catch (error) {
      await prisma.returnRequest.updateMany({
        where: {
          id: requestId,
          status: "PROCESSING",
          stripeRefundId: null,
        },
        data: {
          status: "PENDING",
        },
      });

      throw error;
    }
  } catch (error) {
    console.error("Admin return decision error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to process this return request.",
      },
      { status: 500 }
    );
  }
}
