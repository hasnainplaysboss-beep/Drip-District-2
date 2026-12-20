import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");

  if (!secret || !webhookSecret || !signature) {
    return NextResponse.json(
      { error: "Webhook is not configured." },
      { status: 503 }
    );
  }

  const stripe = new Stripe(secret);

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      Buffer.from(await req.arrayBuffer()),
      signature,
      webhookSecret
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;

    if (session.payment_status === "paid") {
      const address = session.shipping_details?.address;

      await prisma.order.updateMany({
        where: {
          stripeSessionId: session.id,
          status: "PENDING",
        },
        data: {
          status: "PAID",
          paidAt: new Date(event.created * 1000),
          stripePaymentIntentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : null,

          shippingName:
            session.shipping_details?.name ||
            session.customer_details?.name ||
            null,

          shippingPhone:
            session.customer_details?.phone || null,

          shippingAddress1: address?.line1 || null,
          shippingAddress2: address?.line2 || null,
          shippingCity: address?.city || null,
          shippingCounty: address?.state || null,
          shippingPostcode: address?.postal_code || null,
          shippingCountry: address?.country || null,
        },
      });
    }
  }

  if (
    event.type === "checkout.session.expired" ||
    event.type === "checkout.session.async_payment_failed"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;

    await prisma.order.updateMany({
      where: {
        stripeSessionId: session.id,
        status: "PENDING",
      },
      data: {
        status: "CANCELLED",
      },
    });
  }

  return NextResponse.json({ received: true });
}
