import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatGBP } from "@/lib/money";
import ProductCardImage from "@/components/ProductCardImage";

export const dynamic = "force-dynamic";

const categories: Record<string, string> = {
  "mens-clothing": "Mens Clothing",
  "womens-clothing": "Womens Clothing",
  electronics: "Electronics",
  "mens-accessories": "Mens Accessories",
  "womens-accessories": "Womens Accessories",
  "mens-footwear": "Mens Footwear",
  "womens-footwear": "Womens Footwear",
};
const PAGE_SIZE = 20;

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string; subcategory: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ category, subcategory }, query] = await Promise.all([params, searchParams]);
  const categoryKey =
    category === "clothing" ? `${subcategory}-clothing` :
    category === "accessories" ? `${subcategory}-accessories` :
    category === "footwear" ? `${subcategory}-footwear` :
    category === "electronics" ? "electronics" : "";
  const selectedCategory = categories[categoryKey];
  if (!selectedCategory) notFound();

  const requestedPage = Math.max(1, Number.parseInt(query.page || "1", 10) || 1);
  const where = { active: true, category: selectedCategory };
  const totalProducts = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const products = await prisma.product.findMany({
    where,
    select: {
      id: true,
      slug: true,
      title: true,
      images: true,
      variants: {
        where: { active: true },
        select: { pricePence: true },
        orderBy: { pricePence: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const pageHref = (page: number) => page > 1 ? `?page=${page}` : "?";

  return (
    <>
      <div className="page-intro">
        <div className="eyebrow">DRIP DISTRICT</div>
        <h1>{selectedCategory.toUpperCase()}</h1>
        <p>Discover the latest from Drip District.</p>
      </div>
      <section className="section">
        <div className="product-grid">
          {products.map((product) => (
            <Link className="product-card" href={`/product/${product.slug}`} key={product.id}>
              <ProductCardImage src={product.images[0] ?? null} alt={product.title} />
              <h3>{product.title}</h3>
              <p>{product.variants.length ? formatGBP(product.variants[0].pricePence) : "Price unavailable"}</p>
            </Link>
          ))}
        </div>
        {products.length === 0 && <p className="muted">Products will appear here once added in the admin dashboard.</p>}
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
