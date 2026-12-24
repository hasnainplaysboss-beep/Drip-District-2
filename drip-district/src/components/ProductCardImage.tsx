"use client";

import { useEffect, useRef, useState } from "react";

type ProductCardImageProps = {
  src?: string | null;
  alt: string;
};

export default function ProductCardImage({ src, alt }: ProductCardImageProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);

    // Cached images can finish before React hydrates and attaches onLoad.
    // Check the actual image element after every source change as well.
    const image = imageRef.current;
    if (image?.complete) {
      if (image.naturalWidth > 0) {
        setLoaded(true);
      } else {
        setFailed(true);
      }
    }
  }, [src]);

  if (!src || failed) {
    return <div className="product-image-frame product-image-placeholder" role="img" aria-label={alt} />;
  }

  return (
    <div className="product-image-frame">
      {!loaded && <div className="product-image-loading" aria-hidden="true" />}
      <img
        ref={imageRef}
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
