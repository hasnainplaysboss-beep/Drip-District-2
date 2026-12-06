
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatGBP } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function ElectronicsPage() {
  const products = await prisma.product.findMany({
    where: {
      active: true,
      category: {
        equals: "Electronics",
        mode: "insensitive",
      },
    },
    include: {
      variants: {
        where: { active: true },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <>
      <div className="page-intro">
        <div className="eyebrow">DRIP PLUGZ</div>
        <h1>ELECTRONICS</h1>
        <p>Discover the latest tech and electronic essentials.</p>
        <Link className="outline-button" href="/shop">
          SHOP ALL PRODUCTS →
        </Link>
      </div>

      <section className="section">
        <div className="product-grid">
          {products.map((p) => (
            <Link
              className="product-card"
              href={`/product/${p.slug}`}
              key={p.id}
            >
              <div
                className="product-image"
                style={{
                  backgroundImage: p.images[0]
                    ? `url(${p.images[0]})`
                    : undefined,
                }}
              />
              <h3>{p.title}</h3>
              <p>
                {p.variants.length
                  ? formatGBP(
                      Math.min(...p.variants.map((v) => v.pricePence))
                    )
                  : "Price unavailable"}
              </p>
            </Link>
          ))}
        </div>

        {products.length === 0 && (
          <p className="muted">
            No electronics products found yet.
          </p>
        )}
      </section>
    </>
  );
}
