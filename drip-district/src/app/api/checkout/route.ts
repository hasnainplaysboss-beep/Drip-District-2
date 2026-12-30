import { NextResponse } from "next/server";
import Stripe from "stripe";
import { randomInt, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/customer-auth";

export const runtime = "nodejs";

async function generateOrderNumber() {
  for (let attempt = 0; attempt < 20; attempt++) {
    const number = "DP-" + randomInt(0, 1000000).toString().padStart(6, "0");
    const existing = await prisma.order.findUnique({ where: { orderNumber: number }, select: { id: true } });
    if (!existing) return number;
  }
  throw new Error("Unable to generate a unique order number. Please try again.");
}

export async function POST(req: Request) {
  try {
    const customer = await getCustomerSession();
    if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ error: "Payments are not configured." }, { status: 503 });
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const items = body.items;
    const deliveryOption = body.deliveryOption;
    const visitorId = typeof body.visitorId === "string" && body.visitorId.length <= 100 ? body.visitorId : null;
    const cookieHeader = req.headers.get("cookie") || "";
    const cookieMatch = cookieHeader.match(/(?:^|;\s*)dd_discount_device=([a-zA-Z0-9-]{20,100})(?:;|$)/);
    const deviceId = cookieMatch?.[1] || randomUUID();
    if (!email.includes("@") || !Array.isArray(items) || !items.length || items.length > 40) return NextResponse.json({ error: "Enter a valid email and add items to your basket." }, { status: 400 });
    if (!["STANDARD", "NEXT_DAY", "CHINA"].includes(deliveryOption)) return NextResponse.json({ error: "Please select a delivery option." }, { status: 400 });
    const ids = items.map((item: { variantId: string }) => String(item.variantId));
    if (new Set(ids).size !== ids.length) return NextResponse.json({ error: "Duplicate basket variants are not accepted." }, { status: 400 });
    const variants = await prisma.productVariant.findMany({ where: { id: { in: ids }, active: true }, include: { product: true } });
    if (variants.length !== items.length || variants.some((variant) => !variant.product.active)) return NextResponse.json({ error: "One or more products are unavailable." }, { status: 400 });
    const expectedRegion = deliveryOption === "CHINA" ? "CHINA" : "UK";
    if (variants.some((variant) => variant.deliveryRegion !== expectedRegion)) return NextResponse.json({ error: deliveryOption === "CHINA" ? "Your basket contains UK-delivery products. Please select UK delivery." : "Your basket contains China-delivery products. Please select China Shipping." }, { status: 400 });
    const cleanItems = items.map((item: { variantId: string; quantity: number }) => {
      const variant = variants.find((candidate) => candidate.id === item.variantId);
      if (!variant) throw new Error("Product variant not found.");
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > variant.stock) throw new Error("Insufficient stock for " + variant.product.title + ".");
      return { variant, quantity: item.quantity };
    });
    const subtotal = cleanItems.reduce((sum, item) => sum + item.variant.pricePence * item.quantity, 0);
    const deliveryPence = deliveryOption === "CHINA" ? 0 : deliveryOption === "NEXT_DAY" ? 499 : subtotal >= 7500 ? 0 : 399;
    let discountRecord: { code: string; percentOff: number; amountOffPence: number | null } | null = null;
    let discountPence = 0;
    const code = typeof body.discountCode === "string" ? body.discountCode.trim().toUpperCase() : "";
    if (code) {
      const discount = await prisma.discountCode.findUnique({ where: { code } });
      if (!discount || !discount.active || (discount.expiresAt && discount.expiresAt <= new Date()) || (discount.usageLimit !== null && discount.usedCount >= discount.usageLimit) || subtotal < discount.minSpendPence) {
        return NextResponse.json({ error: "That discount code is invalid, expired or doesn't meet its minimum spend." }, { status: 400 });
      }
      if (discount.perCustomerLimit !== null) {
        if (!deviceId) return NextResponse.json({ error: "We could not verify this device. Refresh checkout and try again." }, { status: 400 });
        const identifiers = [
          { discountDeviceId: deviceId },
          { email },
          ...(customer?.id ? [{ userId: customer.id }] : []),
        ];
        const priorUses = await prisma.order.count({
          where: { discountCode: discount.code, status: { not: "CANCELLED" }, OR: identifiers },
        });
        if (priorUses >= discount.perCustomerLimit) {
          return NextResponse.json({ error: "You have reached the maximum number of times this discount code can be used." }, { status: 400 });
        }
      }
      discountRecord = { code: discount.code, percentOff: discount.percentOff, amountOffPence: discount.amountOffPence };
      discountPence = discount.amountOffPence !== null
        ? Math.min(subtotal, discount.amountOffPence)
        : Math.min(subtotal, Math.round(subtotal * discount.percentOff / 100));
    }
    const total = subtotal - discountPence + deliveryPence;
    const orderNumber = await generateOrderNumber();
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const storeUrl = process.env.STORE_URL || new URL(req.url).origin;
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = cleanItems.map((item) => ({
      price_data: { currency: "gbp", product_data: { name: item.variant.product.title + " — " + item.variant.deliveryRegion + " delivery" }, unit_amount: item.variant.pricePence },
      quantity: item.quantity,
    }));
    const deliveryName = deliveryOption === "CHINA" ? "China Shipping (FREE · 2–3 weeks)" : deliveryOption === "NEXT_DAY" ? "UK Next Day Delivery" : "UK Standard Delivery (2–5 working days)";
    lineItems.push({ price_data: { currency: "gbp", product_data: { name: deliveryName }, unit_amount: deliveryPence }, quantity: 1 });
    let couponId: string | undefined;
    if (discountRecord && discountPence > 0) {
      const coupon = await stripe.coupons.create({ amount_off: discountPence, currency: "gbp", duration: "once", name: discountRecord.code });
      couponId = coupon.id;
    }
    const session = await stripe.checkout.sessions.create({
      mode: "payment", customer_email: email, shipping_address_collection: { allowed_countries: ["GB"] },
      phone_number_collection: { enabled: true }, line_items: lineItems, discounts: couponId ? [{ coupon: couponId }] : undefined,
      ui_mode: "embedded", return_url: storeUrl + "/checkout/success?session_id={CHECKOUT_SESSION_ID}",
      metadata: { source: "drip-district", customerId: customer?.id || "", deliveryOption, deliveryPence: String(deliveryPence), orderNumber, visitorId: visitorId || "", discountCode: discountRecord?.code || "" },
    });
    if (discountPence > 0) {
      const appliedDiscount = session.total_details?.amount_discount ?? 0;
      if (appliedDiscount !== discountPence) {
        await stripe.checkout.sessions.expire(session.id).catch(() => undefined);
        throw new Error("Stripe did not apply the full discount. You have not been charged. Please try again or contact us.");
      }
    }
    const confirmedTotal = session.amount_total ?? total;
    await prisma.order.create({
      data: {
        orderNumber, userId: customer?.id || null, email, stripeSessionId: session.id,
        subtotalPence: subtotal, deliveryPence, totalPence: confirmedTotal, discountCode: discountRecord?.code || null, discountPence, visitorId, discountDeviceId: deviceId,
        items: { create: cleanItems.map((item) => ({
          variantId: item.variant.id, productTitle: item.variant.product.title,
          variantLabel: item.variant.deliveryRegion + (item.variant.size ? " / " + item.variant.size : "") + (item.variant.colour ? " / " + item.variant.colour : ""),
          quantity: item.quantity, unitPricePence: item.variant.pricePence,
        })) },
      },
    });
    if (!session.client_secret) throw new Error("Stripe did not return an embedded checkout secret.");
    const response = NextResponse.json({ clientSecret: session.client_secret });
    if (!cookieMatch) response.cookies.set("dd_discount_device", deviceId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 400 });
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create checkout session." }, { status: 400 });
  }
}
