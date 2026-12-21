import Link from "next/link";

const categories = [
  {
    title: "Clothing",
    href: "/shop?category=Womens%20Clothing",
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1400&q=85",
  },
  {
    title: "Footwear",
    href: "/shop?category=Womens%20Footwear",
    image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=1400&q=85",
  },
  {
    title: "Accessories",
    href: "/shop?category=Womens%20Accessories",
    image: "https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=1400&q=85",
  },
];

export default function WomensPage() {
  return (
    <>
      <section className="page-intro">
        <div className="eyebrow">DRIP PLUGZ / WOMEN&apos;S</div>
        <h1>WOMEN&apos;S COLLECTION</h1>
        <p>Explore clothing, footwear and accessories.</p>
      </section>
      <section
        className="category-grid"
        aria-label="Women's categories"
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
