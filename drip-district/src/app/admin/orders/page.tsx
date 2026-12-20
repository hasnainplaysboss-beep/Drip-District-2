
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import OrderActions from "./OrderActions";
import ReturnRequestActions from "./ReturnRequestActions";

export const dynamic = "force-dynamic";

function money(pence: number) {
  return `£${(pence / 100).toFixed(2)}`;
}

const filters = [
  { key: "pending", label: "Pending" },
  { key: "shipped", label: "Shipped" },
  { key: "paid", label: "Paid" },
  { key: "requests", label: "Requests" },
];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  if (!(await isAdmin())) {
    redirect("/admin/login");
  }

  const params = await searchParams;
  const requestedFilter = params.filter || "pending";

  const activeFilter = filters.some(
    (filter) => filter.key === requestedFilter
  )
    ? requestedFilter
    : "pending";

  const orders = await prisma.order.findMany({
    orderBy: {
      createdAt: "desc",
    },
    include: {
      items: true,
      returnRequest: true,
    },
  });

  const pendingOrders = orders.filter(
    (order) => order.status === "PENDING"
  );

  const shippedOrders = orders.filter(
    (order) => order.status === "SHIPPED"
  );

  const paidOrders = orders.filter((order) =>
    [
      "PAID",
      "PROCESSING",
      "DELIVERED",
      "PARTIALLY_REFUNDED",
      "REFUNDED",
    ].includes(order.status)
  );

  const returnRequests = orders.filter(
    (order) => order.returnRequest !== null
  );

  const totalRevenue = paidOrders.reduce(
    (sum, order) => sum + order.totalPence,
    0
  );

  const visibleOrders =
    activeFilter === "pending"
      ? pendingOrders
      : activeFilter === "shipped"
        ? shippedOrders
        : activeFilter === "paid"
          ? paidOrders
          : returnRequests;

  return (
    <section className="section">
      <div className="eyebrow">DRIPPLUGZ / <Link href="/admin" style={{ color: "inherit", textDecoration: "none" }}>ADMIN</Link></div>

      <h1 className="section-heading">ORDERS</h1>

      <p className="muted">
        View customer purchases, payment details, delivery information
        and return requests.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "16px",
          margin: "28px 0",
        }}
      >
        <div className="simple-card">
          <h2>{orders.length}</h2>
          <p>Total orders</p>
        </div>

        <div className="simple-card">
          <h2>{pendingOrders.length}</h2>
          <p>Pending payment</p>
        </div>

        <div className="simple-card">
          <h2>{paidOrders.length}</h2>
          <p>Paid orders</p>
        </div>

        <div className="simple-card">
          <h2>{money(totalRevenue)}</h2>
          <p>Paid order revenue</p>
        </div>
      </div>

      <nav
        aria-label="Order filters"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
          margin: "24px 0",
        }}
      >
        {filters.map((filter) => {
          const count =
            filter.key === "pending"
              ? pendingOrders.length
              : filter.key === "shipped"
                ? shippedOrders.length
                : filter.key === "paid"
                  ? paidOrders.length
                  : returnRequests.length;

          const active = activeFilter === filter.key;

          return (
            <Link
              key={filter.key}
              href={`/admin/orders?filter=${filter.key}`}
              aria-current={active ? "page" : undefined}
              style={{
                display: "inline-block",
                padding: "12px 16px",
                borderRadius: "5px",
                border: "1px solid var(--border, #ccc)",
                background: active ? "#222" : "transparent",
                color: active ? "#fff" : "inherit",
                textDecoration: "none",
                fontWeight: 700,
              }}
            >
              {filter.label} ({count})
            </Link>
          );
        })}
      </nav>

      <h2 className="section-heading">
        {filters.find((filter) => filter.key === activeFilter)?.label}
      </h2>

      {visibleOrders.length === 0 ? (
        <p className="muted">
          {activeFilter === "requests"
            ? "There are no return requests."
            : "There are no orders in this section."}
        </p>
      ) : (
        <div style={{ display: "grid", gap: "20px" }}>
          {visibleOrders.map((order) => {
            const request = order.returnRequest;

            return (
              <article
                key={order.id}
                className="simple-card"
                style={{
                  padding: "20px",
                  overflowWrap: "anywhere",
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
                    <h2 style={{ margin: 0 }}>
                      Order #{order.orderNumber || order.id.slice(-8).toUpperCase()}
                    </h2>

                    <p className="muted">
                      {order.createdAt.toLocaleString("en-GB")}
                    </p>
                  </div>

                  <strong>{order.status}</strong>
                </div>

                <hr style={{ margin: "16px 0", opacity: 0.2 }} />

                <h3>Customer</h3>

                <p>{order.email}</p>

                {order.shippingName && (
                  <p>Name: {order.shippingName}</p>
                )}

                {order.shippingPhone && (
                  <p>Phone: {order.shippingPhone}</p>
                )}

                <h3>Delivery address</h3>

                <p>
                  {[
                    order.shippingAddress1,
                    order.shippingAddress2,
                    order.shippingCity,
                    order.shippingCounty,
                    order.shippingPostcode,
                    order.shippingCountry,
                  ]
                    .filter(Boolean)
                    .join(", ") || "No shipping address recorded"}
                </p>

                <h3>Items</h3>

                <ul>
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.productTitle} — {item.variantLabel}
                      {" × "}
                      {item.quantity}
                      {" — "}
                      {money(item.unitPricePence * item.quantity)}
                    </li>
                  ))}
                </ul>

                <hr style={{ margin: "16px 0", opacity: 0.2 }} />

                <p>Subtotal: {money(order.subtotalPence)}</p>
                <p>Delivery: {money(order.deliveryPence)}</p>

                <h3>Total: {money(order.totalPence)}</h3>

                {order.cancellationRefundAmountPence !== null && (
                  <p>
                    Cancellation refund:{" "}
                    {money(order.cancellationRefundAmountPence)}
                  </p>
                )}

                <h3>Tracking</h3>

                <p>
                  Carrier: {order.trackingCarrier || "Not added"}
                </p>

                <p>
                  Tracking number: {order.trackingNumber || "Not added"}
                </p>

                {activeFilter === "requests" && request && (
                  <div
                    style={{
                      marginTop: "20px",
                      padding: "16px",
                      border: "1px solid var(--border, #ccc)",
                      borderRadius: "6px",
                    }}
                  >
                    <h3>RETURN REQUEST</h3>

                    <p>
                      <strong>Request status:</strong> {request.status}
                    </p>

                    <p>
                      <strong>Request date:</strong>{" "}
                      {request.requestedAt.toLocaleString("en-GB")}
                    </p>

                    <p>
                      <strong>Reason:</strong>
                    </p>

                    <p style={{ whiteSpace: "pre-wrap" }}>
                      {request.reason}
                    </p>

                    {request.refundAmountPence !== null && (
                      <p>
                        <strong>Refund amount:</strong>{" "}
                        {money(request.refundAmountPence)}
                      </p>
                    )}

                    {request.adminNote && (
                      <p>
                        <strong>Admin note:</strong> {request.adminNote}
                      </p>
                    )}

                    {request.status === "PENDING" && (
                      <ReturnRequestActions requestId={request.id} />
                    )}

                    {request.status === "PROCESSING" && (
                      <p className="muted">
                        Refund processing. Check Stripe before taking further action.
                      </p>
                    )}
                  </div>
                )}

                <OrderActions
                  orderId={order.id}
                  status={order.status}
                  trackingCarrier={order.trackingCarrier}
                  trackingNumber={order.trackingNumber}
                />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
