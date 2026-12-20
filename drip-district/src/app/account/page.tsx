

import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import OrderCustomerActions from "./OrderCustomerActions";
import ProfileForm from "./ProfileForm";

export const dynamic = "force-dynamic";

function formatPrice(pence: number) {
  return (pence / 100).toLocaleString("en-GB", {
    style: "currency",
    currency: "GBP",
  });
}

function formatDate(date: Date) {
  return new Date(date).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function trackingUrl(carrier: string, tracking: string) {
  const name = carrier.toLowerCase();

  if (name.includes("royal mail")) {
    return `https://www.royalmail.com/track-your-item#/tracking-results/${encodeURIComponent(tracking)}`;
  }

  if (name.includes("evri")) {
    return `https://www.evri.com/track/parcel/${encodeURIComponent(tracking)}`;
  }

  if (name.includes("dpd")) {
    return `https://www.dpd.co.uk/apps/tracking/?reference=${encodeURIComponent(tracking)}`;
  }

  return null;
}

export default async function AccountPage() {
  const session = await getCustomerSession();

  if (!session) {
    redirect("/login");
  }

  const [profile, orders] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.id },
      select: {
        name: true,
        email: true,
        phone: true,
        address1: true,
        address2: true,
        city: true,
        county: true,
        postcode: true,
        country: true,
      },
    }),

    prisma.order.findMany({
      where: { OR: [{ userId: session.id }, { email: session.email }] },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        totalPence: true,
        createdAt: true,
        trackingNumber: true,
        trackingCarrier: true,
        returnRequest: {
          select: {
            status: true,
          },
        },
        items: {
          select: {
            productTitle: true,
            variantLabel: true,
            quantity: true,
          },
        },
      },
    }),
  ]);

  if (!profile) {
    redirect("/login");
  }

  return (
    <section className="section">
      <div className="eyebrow">DRIP DISTRICT</div>
      <h1 className="section-heading">MY ACCOUNT.</h1>

      <p>
        Welcome back, {profile.name || profile.email}.
      </p>

      <div
        id="account"
        style={{
          marginTop: "35px",
          padding: "24px",
          border: "1px solid #333",
          borderRadius: "10px",
        }}
      >
        <h2 style={{ marginBottom: "20px" }}>
          ACCOUNT DETAILS
        </h2>

        <ProfileForm profile={profile} />
      </div>

      <div
        id="orders"
        style={{
          marginTop: "45px",
          scrollMarginTop: "100px",
        }}
      >
        <h2 className="section-heading">MY ORDERS.</h2>

        {orders.length === 0 ? (
          <div style={{ marginTop: "20px" }}>
            <p>You haven&apos;t placed any orders yet.</p>
            <Link className="outline-button" href="/shop">
              START SHOPPING
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "20px", marginTop: "20px" }}>
            {orders.map((order) => {
              const trackingLink =
                order.trackingNumber && order.trackingCarrier
                  ? trackingUrl(
                      order.trackingCarrier,
                      order.trackingNumber
                    )
                  : null;

              return (
                <article
                  key={order.id}
                  style={{
                    padding: "22px",
                    border: "1px solid #333",
                    borderRadius: "10px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <h3>
                        ORDER {order.orderNumber || order.id.slice(-8).toUpperCase()}
                      </h3>
                      <p style={{ opacity: 0.7, marginTop: "6px" }}>
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <strong>{order.status.replaceAll("_", " ")}</strong>
                  </div>

                  <p style={{ marginTop: "15px" }}>
                    Total: <strong>{formatPrice(order.totalPence)}</strong>
                  </p>

                  <div style={{ marginTop: "15px" }}>
                    {order.items.map((item, index) => (
                      <p key={index} style={{ marginBottom: "7px" }}>
                        {item.productTitle} — {item.variantLabel}
                        {" × "}
                        {item.quantity}
                      </p>
                    ))}
                  </div>

                  {trackingLink && (
                    <p style={{ marginTop: "15px" }}>
                      <a
                        href={trackingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ textDecoration: "underline" }}
                      >
                        Track your delivery
                      </a>
                    </p>
                  )}

                  {order.trackingNumber && !trackingLink && (
                    <p style={{ marginTop: "12px" }}>
                      Tracking: {order.trackingCarrier} — {order.trackingNumber}
                    </p>
                  )}

                  <div style={{ marginTop: "18px" }}>
                    <OrderCustomerActions
                      orderId={order.id}
                      status={order.status}
                      createdAt={order.createdAt.toISOString()}
                      returnRequest={order.returnRequest}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
