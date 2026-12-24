"use client";

import { useEffect, useState } from "react";

type ProductCardImageProps = {
  src?: string | null;
  alt: string;
};

export default function ProductCardImage({ src, alt }: ProductCardImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <div className="product-image-frame product-image-placeholder" role="img" aria-label={alt} />;
  }

  return (
    <div className="product-image-frame">
      {!loaded && <div className="product-image-loading" aria-hidden="true" />}
      <img
        className={loaded ? "product-image product-image-loaded" : "product-image product-image-pending"}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
