import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { formatGBP } from "@/lib/money";
import RemoveWishlistItem from "./RemoveWishlistItem";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const session = await getCustomerSession();
  if (!session) redirect("/login?redirect=%2Fwishlist");

  const items = await prisma.wishlistItem.findMany({
    where: { userId: session.id },
    include: {
      product: {
        include: { variants: { where: { active: true }, select: { pricePence: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section className="section">
      <div className="eyebrow">DRIP PLUGZ / YOUR ACCOUNT</div>
      <h1 className="section-heading">MY WISHLISTS.</h1>
      <p style={{ color: "#aaa", marginBottom: "28px" }}>Products you save are kept here so you can come back to them later.</p>
      {items.length === 0 ? (
        <div style={{ border: "1px solid #393939", padding: "28px", maxWidth: "620px" }}>
          <h2 style={{ marginTop: 0 }}>Your wishlist is empty.</h2>
          <p style={{ color: "#aaa" }}>Browse the shop and tap “Add to wishlist” on products you want to save.</p>
          <Link className="outline-button" href="/shop">EXPLORE THE SHOP</Link>
        </div>
      ) : (
        <div className="product-grid">
          {items.map(({ id, product }) => {
            const price = product.variants.length ? Math.min(...product.variants.map((variant) => variant.pricePence)) : null;
            return (
              <article className="product-card" key={id}>
                <Link href={`/product/${product.slug}`}>
                  <div className="product-image" style={{ backgroundImage: product.images[0] ? `url("${product.images[0]}")` : undefined }} />
                  <h3>{product.title}</h3>
                </Link>
                <p>{price === null ? "Price unavailable" : `From ${formatGBP(price)}`}</p>
                <div style={{ padding: "0 12px 16px" }}><RemoveWishlistItem productId={product.id} /></div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
