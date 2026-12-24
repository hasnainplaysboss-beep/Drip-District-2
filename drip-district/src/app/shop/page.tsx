import { Prisma } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatGBP } from "@/lib/money";
import ShopFilters from "./ShopFilters";
import ProductCardImage from "@/components/ProductCardImage";

export const dynamic = "force-dynamic";

type ShopProduct = Prisma.ProductGetPayload<{
  include: { variants: { where: { active: true } } };
}>;

type ShopProps = {
  searchParams: Promise<{
    category?: string;
    sort?: string;
    q?: string;
    gender?: string;
    page?: string;
  }>;
};

const PAGE_SIZE = 24;

export default async function Shop({ searchParams }: ShopProps) {
  const params = await searchParams;
  const category = params.category || "all";
  const sort = params.sort || "newest";
  const searchQuery = params.q?.trim().slice(0, 100) || "";
  const gender = params.gender === "men" ? "Mens " : params.gender === "women" ? "Womens " : "";
  const requestedPage = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);

  const conditions: Prisma.ProductWhereInput[] = [{ active: true }];
  if (category !== "all") conditions.push({ category: { equals: category, mode: "insensitive" } });
  if (gender) conditions.push({ category: { startsWith: gender, mode: "insensitive" } });
  if (searchQuery) {
    conditions.push({
      OR: [
        { title: { contains: searchQuery, mode: "insensitive" } },
        { category: { contains: searchQuery, mode: "insensitive" } },
      ],
    });
  }
  const where: Prisma.ProductWhereInput = { AND: conditions };

  const totalProducts = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  let products: ShopProduct[] = await prisma.product.findMany({
    where,
    include: { variants: { where: { active: true }, orderBy: { pricePence: "asc" } } },
    orderBy: { createdAt: "desc" },
    ...(sort === "newest" ? { skip: (currentPage - 1) * PAGE_SIZE, take: PAGE_SIZE } : {}),
  });

  const getPrice = (product: ShopProduct) =>
    product.variants.length ? product.variants[0].pricePence : null;

  if (sort === "low" || sort === "high") {
    products.sort((a, b) =>
      sort === "low"
        ? (getPrice(a) ?? Infinity) - (getPrice(b) ?? Infinity)
        : (getPrice(b) ?? -Infinity) - (getPrice(a) ?? -Infinity)
    );
    products = products.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  }

  const pageHref = (page: number) => {
    const next = new URLSearchParams();
    if (category !== "all") next.set("category", category);
    if (sort !== "newest") next.set("sort", sort);
    if (searchQuery) next.set("q", searchQuery);
    if (params.gender) next.set("gender", params.gender);
    if (page > 1) next.set("page", String(page));
    const query = next.toString();
    return query ? `/shop?${query}` : "/shop";
  };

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
            <Link className="product-card" href={`/product/${p.slug}`} key={p.id}>
              <ProductCardImage src={p.images[0] ?? null} alt={p.title} />
              <h3>{p.title}</h3>
              <p>{getPrice(p) !== null ? formatGBP(getPrice(p)!) : "Price unavailable"}</p>
            </Link>
          ))}
        </div>
        {products.length === 0 && <p className="muted">No products found in this category.</p>}
        {totalPages > 1 && (
          <nav aria-label="Product pages" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 18, marginTop: 32 }}>
            {currentPage > 1 ? <Link href={pageHref(currentPage - 1)}>← PREVIOUS</Link> : <span className="muted">← PREVIOUS</span>}
            <span className="muted">PAGE {currentPage} OF {totalPages}</span>
            {currentPage < totalPages ? <Link href={pageHref(currentPage + 1)}>NEXT →</Link> : <span className="muted">NEXT →</span>}
          </nav>
        )}
      </section>
    </>
  );
}
