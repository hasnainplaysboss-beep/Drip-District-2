import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const customer = await getCustomerSession();
    if (!customer) return NextResponse.json({ error: "Sign in to view and pay for your order." }, { status: 401 });
    if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "Payments are not configured." }, { status: 503 });

    const body = await request.json();
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    if (!orderId) return NextResponse.json({ error: "Order not found." }, { status: 400 });

    const order = await prisma.order.findFirst({
      where: { id: orderId, OR: [{ userId: customer.id }, { email: customer.email }] },
      select: { id: true, status: true, stripeSessionId: true },
    });
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.status !== "PENDING" || !order.stripeSessionId) {
      return NextResponse.json({ error: "This order is no longer awaiting payment." }, { status: 409 });
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
    if (session.status !== "open" || session.expires_at * 1000 <= Date.now() || !session.url) {
      await prisma.order.updateMany({ where: { id: order.id, status: "PENDING" }, data: { status: "CANCELLED" } });
      return NextResponse.json({ error: "This checkout link has expired. Please add the items to your basket and place a new order." }, { status: 410 });
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Reopen checkout error:", error);
    return NextResponse.json({ error: "Unable to reopen checkout. Please try again." }, { status: 500 });
  }
}
