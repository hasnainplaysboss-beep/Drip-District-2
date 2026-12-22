

import { Prisma } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatGBP } from "@/lib/money";
import ShopFilters from "./ShopFilters";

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
    q?: string;
    gender?: string;
  }>;
};

export default async function Shop({ searchParams }: ShopProps) {
  const params = await searchParams;

  const category = params.category || "all";
  const sort = params.sort || "newest";
  const searchQuery = params.q?.trim() || "";
  const gender = params.gender === "men" ? "Mens " : params.gender === "women" ? "Womens " : "";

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
        ...(gender
          ? {
              category: {
                startsWith: gender,
                mode: "insensitive" as const,
              },
            }
          : {}),
        ...(searchQuery
          ? {
              OR: [
                { title: { contains: searchQuery, mode: "insensitive" as const } },
                { category: { contains: searchQuery, mode: "insensitive" as const } },
              ],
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
    throw error;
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
        <h1>{searchQuery ? `SEARCH RESULTS FOR “${searchQuery}”` : category === "all" ? "SHOP ALL" : category.toUpperCase()}</h1>
        <p>Discover the latest clothing, electronics and accessories.</p>
      </div>

      <ShopFilters category={category} sort={sort} />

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
