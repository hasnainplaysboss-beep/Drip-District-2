"use client";

import { useState } from "react";
import ProductBuy from "./ProductBuy";
import ProductGallery from "./ProductGallery";
import WishlistButton from "./WishlistButton";

type Variant = {
  id: string;
  pricePence: number;
  region: string;
  stock: number;
  size: string | null;
  colour: string | null;
};

export default function ProductExperience({
  images,
  imageColours,
  title,
  description,
  reviewCount,
  product,
}: {
  images: string[];
  imageColours: string[];
  title: string;
  description: string;
  reviewCount: number;
  product: { id: string; title: string; variants: Variant[] };
}) {
  const [selectedColour, setSelectedColour] = useState<string | null>(null);

  return (
    <section className="section product-detail-layout">
      <div className="product-detail-gallery">
        <ProductGallery
          images={images}
          imageColours={imageColours}
          selectedColour={selectedColour}
          title={title}
        />
      </div>
      <div className="product-detail-info">
        <p>{description}</p>
        <p>{reviewCount} customer reviews</p>
        <WishlistButton productId={product.id} productTitle={product.title} />
        <ProductBuy product={product} onColourChange={setSelectedColour} />
      </div>
    </section>
  );
}
