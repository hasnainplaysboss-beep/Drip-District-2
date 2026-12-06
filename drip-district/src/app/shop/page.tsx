
import { Prisma } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatGBP } from "@/lib/money";

export const dynamic = "force-dynamic";

type ShopProduct = Prisma.ProductGetPayload<{
  include: {
    variants: {
      where: { active: true };
    };
  };
}>;

type ShopProps = {
  searchParams: Promise<{
    category?: string;
    sort?: string;
  }>;
};

export default async function Shop({ searchParams }: ShopProps) {
  const params = await searchParams;

  const category = params.category || "all";
  const sort = params.sort || "newest";

  let products: ShopProduct[] = [];

  try {
    products = await prisma.product.findMany({
      where: {
        active: true,
        ...(category !== "all"
          ? {
              category: {
                equals: category,
                mode: "insensitive",
              },
            }
          : {}),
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
  } catch (error) {
    console.error("Shop products error:", error);
  }

  const getPrice = (product: ShopProduct) =>
    product.variants.length
      ? Math.min(...product.variants.map((v) => v.pricePence))
      : null;

  if (sort === "low") {
    products.sort(
      (a, b) => (getPrice(a) ?? Infinity) - (getPrice(b) ?? Infinity)
    );
  }

  if (sort === "high") {
    products.sort(
      (a, b) => (getPrice(b) ?? -Infinity) - (getPrice(a) ?? -Infinity)
    );
  }

  return (
    <>
      <div className="page-intro">
        <div className="eyebrow">DRIP PLUGZ</div>
        <h1>SHOP ALL</h1>
        <p>Discover the latest clothing, electronics and accessories.</p>
      </div>

      <div className="filter-row">
        <select
          aria-label="Category"
          value={category}
          onChange={(e) => {
            const params = new URLSearchParams(window.location.search);
            params.set("category", e.target.value);
            window.location.href = `/shop?${params.toString()}`;
          }}
        >
          <option value="all">All categories</option>
          <option value="Clothing">Clothing</option>
          <option value="Electronics">Electronics</option>
          <option value="Accessories">Accessories</option>
        </select>

        <select
          aria-label="Sort"
          value={sort}
          onChange={(e) => {
            const params = new URLSearchParams(window.location.search);
            params.set("sort", e.target.value);
            window.location.href = `/shop?${params.toString()}`;
          }}
        >
          <option value="newest">Newest first</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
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
                {getPrice(p) !== null
                  ? formatGBP(getPrice(p)!)
                  : "Price unavailable"}
              </p>
            </Link>
          ))}
        </div>

        {products.length === 0 && (
          <p className="muted">No products found in this category.</p>
        )}
      </section>
    </>
  );
}
