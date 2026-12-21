import Link from "next/link";

const categories = [
  {
    title: "Clothing",
    href: "/shop?category=Mens%20Clothing",
    image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1400&q=85",
  },
  {
    title: "Footwear",
    href: "/shop?category=Mens%20Footwear",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1400&q=85",
  },
  {
    title: "Accessories",
    href: "/shop?category=Mens%20Accessories",
    image: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=1400&q=85",
  },
];

export default function MensPage() {
  return (
    <>
      <section className="page-intro">
        <div className="eyebrow">DRIP PLUGZ / MEN&apos;S</div>
        <h1>MEN&apos;S COLLECTION</h1>
        <p>Explore clothing, footwear and accessories.</p>
      </section>
      <section
        className="category-grid"
        aria-label="Men's categories"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}
      >
        {categories.map((category) => (
          <Link
            key={category.title}
            href={category.href}
            className="category-tile"
            style={{
              backgroundImage: `url(${category.image})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              minHeight: "320px",
            }}
          >
            <div>
              <h2>{category.title.toUpperCase()}</h2>
              <span>SHOP NOW ↗</span>
            </div>
          </Link>
        ))}
      </section>
    </>
  );
}
