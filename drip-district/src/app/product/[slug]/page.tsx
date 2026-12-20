
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ProductExperience from "./ProductExperience";
import ProductReviews from "./ProductReviews";
import AnalyticsTracker from "@/components/AnalyticsTracker";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let p = null;

  try {
    p = await prisma.product.findUnique({
      where: { slug },
      include: {
        variants: {
          where: { active: true },
        },
        reviews: {
          where: { approved: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });
  } catch {}

  if (!p || !p.active) return notFound();

  return (
    <>
      <AnalyticsTracker type="PRODUCT_VIEW" productId={p.id} />
      <div className="page-intro">
        <div className="eyebrow">DRIP DISTRICT / PRODUCT</div>
        <h1>{p.title}</h1>
      </div>

      <ProductExperience
        images={p.images}
        imageColours={p.imageColours}
        title={p.title}
        description={p.description}
        reviewCount={p.reviews.length}
        product={{
          id: p.id,
          title: p.title,
          variants: p.variants.map((v) => ({
            id: v.id,
            pricePence: v.pricePence,
            region: v.deliveryRegion,
            stock: v.stock,
            size: v.size,
            colour: v.colour,
          })),
        }}
      />

      <section className="section">
        <h2 className="section-heading">CUSTOMER REVIEWS</h2>

        {p.reviews.length === 0 && (
          <p>No approved reviews yet. Be the first to review!</p>
        )}

        {p.reviews.map((r) => (
          <article className="simple-card" key={r.id}>
            <b>
              {r.rating}/5
              {r.title ? ` · ${r.title}` : ""}
            </b>

            <p>{r.body}</p>
            {r.imageUrls.map((url, index) => <a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt={"Customer review photo " + (index + 1)} style={{ width: 110, height: 110, objectFit: "cover", margin: "10px 8px 0 0" }} /></a>)}

            {r.verified && <small>Verified purchase</small>}
            <small>Anonymous Customer</small>
          </article>
        ))}

        <ProductReviews productId={p.id} />
      </section>
    </>
  );
}
