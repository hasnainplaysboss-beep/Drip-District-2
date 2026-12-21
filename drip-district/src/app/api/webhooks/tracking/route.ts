import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

async function sendDeliveredEmail(to: string, orderNumber: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  const storeUrl = process.env.STORE_URL || "https://www.dripplugz.co.uk";
  if (!apiKey || !from || !to) return false;
  const reviewUrl = storeUrl + "/account#orders";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Drip Plugz <" + from + ">",
      to: [to],
      subject: "Your Drip Plugz order has been delivered — review it now",
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#111">
        <h1>Your order has been delivered.</h1>
        <p>Good news — order <strong>${orderNumber}</strong> has been marked as delivered by the carrier.</p>
        <p>We hope you love your purchase. Let us know what you think by leaving a product review.</p>
        <p><a href="${reviewUrl}" style="display:inline-block;background:#111;color:#fff;padding:14px 22px;text-decoration:none">REVIEW YOUR ORDER</a></p>
        <p>Thank you for shopping with Drip Plugz.</p>
      </div>`,
      text: "Your Drip Plugz order " + orderNumber + " has been delivered. We hope you love it. Leave a review from your account: " + reviewUrl,
    }),
  });
  if (!response.ok) console.error("Delivery email error:", await response.text());
  return response.ok;
}

export async function POST(req: Request) {
  const secret = process.env.TRACKING_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-tracking-webhook-secret") !== secret) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  let body: { trackingNumber?: unknown; status?: unknown };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }

  const trackingNumber = typeof body.trackingNumber === "string" ? body.trackingNumber.trim() : "";
  const carrierStatus = typeof body.status === "string" ? body.status.trim().toLowerCase().replace(/[_-]+/g, " ") : "";
  if (!trackingNumber || trackingNumber.length > 200 || !carrierStatus) {
    return NextResponse.json({ error: "Tracking number and status are required." }, { status: 400 });
  }
  if (!["delivered", "delivered to recipient", "delivered at address"].includes(carrierStatus)) {
    return NextResponse.json({ received: true, updated: false, reason: "Status is not delivered." });
  }

  const order = await prisma.order.findFirst({
    where: { trackingNumber, status: { in: ["SHIPPED", "DELIVERED"] } },
    select: { id: true, orderNumber: true, email: true, status: true },
  });
  if (!order) return NextResponse.json({ error: "No shipped order matches this tracking number." }, { status: 404 });

  const now = new Date();
  const claimed = await prisma.order.updateMany({
    where: { id: order.id, status: "SHIPPED", deliveredEmailSentAt: null },
    data: { status: "DELIVERED", deliveredAt: now, deliveredEmailSentAt: now },
  });
  if (!claimed.count) {
    return NextResponse.json({ received: true, updated: order.status === "DELIVERED", emailAlreadySent: true });
  }

  const sent = await sendDeliveredEmail(order.email, order.orderNumber || order.id.slice(-8).toUpperCase());
  if (!sent) {
    await prisma.order.updateMany({
      where: { id: order.id, status: "DELIVERED", deliveredEmailSentAt: now },
      data: { deliveredEmailSentAt: null },
    });
    return NextResponse.json({ received: true, updated: true, emailSent: false }, { status: 502 });
  }
  return NextResponse.json({ received: true, updated: true, emailSent: true });
}
