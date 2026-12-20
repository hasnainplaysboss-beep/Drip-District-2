import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";

async function sendEmail(to: string, subject: string, text: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !from || !to) return false;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "Drip Plugz <" + from + ">", to: [to], subject, text }),
  });
  if (!response.ok) console.error("Resend notification error:", await response.text());
  return response.ok;
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !webhookSecret || !signature) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  const stripe = new Stripe(secret);
  let event: Stripe.Event;
  try { event = stripe.webhooks.constructEvent(Buffer.from(await req.arrayBuffer()), signature, webhookSecret); }
  catch { return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 }); }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status === "paid") {
      const order = await prisma.order.findFirst({ where: { stripeSessionId: session.id, status: "PENDING" }, include: { items: true } });
      if (order) {
        const address = session.shipping_details?.address;
        const changed = await prisma.$transaction(async (tx) => {
          const result = await tx.order.updateMany({
            where: { id: order.id, status: "PENDING" },
            data: {
              status: "PAID", paidAt: new Date(event.created * 1000),
              stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : null,
              shippingName: session.shipping_details?.name || session.customer_details?.name || null,
              shippingPhone: session.customer_details?.phone || null, shippingAddress1: address?.line1 || null,
              shippingAddress2: address?.line2 || null, shippingCity: address?.city || null,
              shippingCounty: address?.state || null, shippingPostcode: address?.postal_code || null, shippingCountry: address?.country || null,
            },
          });
          if (!result.count) return false;
          for (const item of order.items) {
            if (!item.variantId) continue;
            const updated = await tx.productVariant.updateMany({ where: { id: item.variantId, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
            if (!updated.count) console.error("PAID ORDER STOCK SHORTFALL", order.orderNumber, item.variantId, item.quantity);
          }
          if (order.discountCode) await tx.discountCode.updateMany({ where: { code: order.discountCode }, data: { usedCount: { increment: 1 } } });
          if (order.visitorId) await tx.analyticsEvent.create({ data: { type: "PURCHASE", visitorId: order.visitorId } });
          await tx.cartRecovery.updateMany({ where: { email: order.email }, data: { recoveredAt: new Date() } });
          return true;
        });
        if (changed) {
          const setting = await prisma.siteSetting.findUnique({ where: { key: "lowStockThreshold" } });
          const parsedThreshold = Number.parseInt(setting?.value ?? "5", 10);
          const threshold = Number.isFinite(parsedThreshold) ? Math.max(0, parsedThreshold) : 5;
          const lowItems: string[] = [];
          for (const item of order.items) {
            if (!item.variantId) continue;
            const variant = await prisma.productVariant.findUnique({ where: { id: item.variantId }, include: { product: true } });
            if (variant && variant.stock <= threshold && (variant.stock + item.quantity > threshold || variant.stock === 0)) lowItems.push(variant.product.title + " — " + (variant.size || "One size") + " / " + (variant.colour || "Default") + ": " + variant.stock + " left");
          }
          const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL;
          if (lowItems.length && adminEmail) await sendEmail(adminEmail, "Drip Plugz low-stock alert", "These variants are at or below your low-stock threshold (" + threshold + "):\n\n" + lowItems.join("\n"));
        }
      }
    }
  }

  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const session = event.data.object as Stripe.Checkout.Session;
    await prisma.order.updateMany({ where: { stripeSessionId: session.id, status: "PENDING" }, data: { status: "CANCELLED" } });
    const email = session.customer_details?.email || session.customer_email || "";
    const recovery = email ? await prisma.cartRecovery.findUnique({ where: { email } }) : null;
    if (recovery && !recovery.recoveredAt && !recovery.sentAt) {
      const storeUrl = process.env.STORE_URL || "https://www.dripplugz.co.uk";
      const sent = await sendEmail(recovery.email, "Your Drip Plugz basket is waiting", "You left items in your basket. Pick up where you left off: " + storeUrl + "/checkout?recovery=" + encodeURIComponent(recovery.token));
      if (sent) await prisma.cartRecovery.update({ where: { id: recovery.id }, data: { sentAt: new Date() } });
    }
  }
  return NextResponse.json({ received: true });
}
