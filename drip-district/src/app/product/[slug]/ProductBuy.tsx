
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/CartProvider";

type Variant = {
  id: string;
  pricePence: number;
  region: string;
  stock: number;
  size: string | null;
  colour: string | null;
};

type Selection = {
  colour: string;
  size: string;
  region: string;
};

const DEFAULT_COLOUR = "Default";
const DEFAULT_SIZE = "One size";

export default function ProductBuy({
  product,
  onColourChange,
}: {
  product: {
    id: string;
    title: string;
    variants: Variant[];
  };
  onColourChange?: (colour: string) => void;
}) {
  const router = useRouter();
  const { add, items, remove, count } = useCart();

  const activeVariants = product.variants;

  const inStockVariants = activeVariants.filter(
    (variant) => variant.stock > 0
  );

  const [selection, setSelection] = useState<Selection>(() => {
    const first = inStockVariants[0];

    return {
      colour: first?.colour || DEFAULT_COLOUR,
      size: first?.size || DEFAULT_SIZE,
      region: first?.region.toUpperCase() || "",
    };
  });

  const [cartOpen, setCartOpen] = useState(false);

  const colours = Array.from(
    new Set(
      activeVariants.map((v) => v.colour || DEFAULT_COLOUR)
    )
  );

  const sizes = Array.from(
    new Set(
      activeVariants.map((v) => v.size || DEFAULT_SIZE)
    )
  );

  const regions = Array.from(
    new Set(
      inStockVariants.map((v) => v.region.toUpperCase())
    )
  ).filter((region) => region === "UK" || region === "CHINA");

  const matches = (
    colour: string,
    size: string,
    region: string
  ) =>
    activeVariants.filter(
      (v) =>
        (v.colour || DEFAULT_COLOUR) === colour &&
        (v.size || DEFAULT_SIZE) === size &&
        v.region.toUpperCase() === region
    );

  const isAvailable = (
    dimension: "colour" | "size" | "region",
    value: string
  ) => {
    const next = { ...selection, [dimension]: value };

    return matches(
      next.colour,
      next.size,
      next.region
    ).some((v) => v.stock > 0);
  };

  const selectedVariant = inStockVariants.find(
    (v) =>
      (v.colour || DEFAULT_COLOUR) === selection.colour &&
      (v.size || DEFAULT_SIZE) === selection.size &&
      v.region.toUpperCase() === selection.region
  );

  const formatPrice = (price: number) =>
    `£${(price / 100).toFixed(2)}`;

  const choose = (
    dimension: "colour" | "size" | "region",
    value: string
  ) => {
    if (!isAvailable(dimension, value)) return;

    setSelection((current) => ({
      ...current,
      [dimension]: value,
    }));
    if (dimension === "colour") onColourChange?.(value);
  };

  const addToBag = () => {
    if (!selectedVariant) return;

    add({
      id: selectedVariant.id,
      title: product.title,
      price: selectedVariant.pricePence,
      quantity: 1,
      delivery: selectedVariant.region.toUpperCase() as
        | "UK"
        | "CHINA",
      colour: selectedVariant.colour || undefined,
      size: selectedVariant.size || undefined,
    });

    setCartOpen(true);
  };

  const buyNow = () => {
    if (!selectedVariant) return;

    add({
      id: selectedVariant.id,
      title: product.title,
      price: selectedVariant.pricePence,
      quantity: 1,
      delivery: selectedVariant.region.toUpperCase() as
        | "UK"
        | "CHINA",
      colour: selectedVariant.colour || undefined,
      size: selectedVariant.size || undefined,
    });

    router.push("/checkout");
  };

  const optionStyle = (
    available: boolean,
    selected: boolean
  ) => ({
    padding: "11px 16px",
    borderRadius: "6px",
    border: selected ? "1px solid white" : "1px solid #444",
    background: available
      ? selected
        ? "#333"
        : "#171717"
      : "#292929",
    color: available ? "#fff" : "#666",
    cursor: available ? "pointer" : "not-allowed",
    opacity: available ? 1 : 0.65,
    fontSize: "14px",
  });

  if (activeVariants.length === 0 || inStockVariants.length === 0) {
    return (
      <div className="simple-form">
        <p>This product is currently out of stock.</p>
        <button className="solid-button" disabled>
          OUT OF STOCK
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="simple-form">
        {/* COLOUR */}
        <div style={{ marginBottom: "20px" }}>
          <p style={{ marginBottom: "10px", fontWeight: 600 }}>
            Colour
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "9px" }}>
            {colours.map((colour) => {
              const available = isAvailable("colour", colour);

              return (
                <button
                  key={colour}
                  type="button"
                  disabled={!available}
                  onClick={() => choose("colour", colour)}
                  style={optionStyle(
                    available,
                    selection.colour === colour
                  )}
                >
                  {colour}
                </button>
              );
            })}
          </div>
        </div>

        {/* SIZE */}
        <div style={{ marginBottom: "20px" }}>
          <p style={{ marginBottom: "10px", fontWeight: 600 }}>
            Size
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "9px" }}>
            {sizes.map((size) => {
              const available = isAvailable("size", size);

              return (
                <button
                  key={size}
                  type="button"
                  disabled={!available}
                  onClick={() => choose("size", size)}
                  style={optionStyle(
                    available,
                    selection.size === size
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* DELIVERY REGION */}
        <div style={{ marginBottom: "22px" }}>
          <p style={{ marginBottom: "10px", fontWeight: 600 }}>
            Delivery Region
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "9px" }}>
            {regions.map((region) => {
              const available = isAvailable("region", region);

              return (
                <button
                  key={region}
                  type="button"
                  disabled={!available}
                  onClick={() => choose("region", region)}
                  style={optionStyle(
                    available,
                    selection.region === region
                  )}
                >
                  {region}
                </button>
              );
            })}
          </div>
        </div>

        {/* PRICE */}
        <div
          style={{
            marginBottom: "18px",
            fontSize: "20px",
            fontWeight: 700,
          }}
        >
          {selectedVariant
            ? formatPrice(selectedVariant.pricePence)
            : "Unavailable"}
        </div>

        {/* ADD TO BAG */}
        <button
          className="solid-button"
          disabled={!selectedVariant}
          onClick={addToBag}
          style={{ width: "100%", marginBottom: "10px" }}
        >
          ADD TO BAG
        </button>

        {/* BUY NOW */}
        <button
          className="solid-button"
          disabled={!selectedVariant}
          onClick={buyNow}
          style={{ width: "100%" }}
        >
          BUY NOW
        </button>
      </div>

      {/* SLIDE-OUT CART */}
      {cartOpen && (
        <div
          onClick={() => setCartOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.65)",
          }}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              height: "100%",
              width: "min(420px, 92vw)",
              background: "#111",
              color: "#fff",
              padding: "25px",
              overflowY: "auto",
              boxShadow: "-5px 0 25px rgba(0,0,0,0.4)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "25px",
              }}
            >
              <h2 style={{ fontSize: "22px", margin: 0 }}>
                YOUR BAG ({count})
              </h2>

              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                style={{
                  background: "none",
                  border: "none",
                  color: "#fff",
                  fontSize: "26px",
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            </div>

            {items.length === 0 ? (
              <p>Your bag is empty.</p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    borderBottom: "1px solid #333",
                    padding: "15px 0",
                  }}
                >
                  <p style={{ fontWeight: 600, margin: "0 0 8px" }}>
                    {item.title}
                  </p>

                  {item.colour && (
                    <p style={{ color: "#aaa", margin: "5px 0" }}>
                      Colour: {item.colour}
                    </p>
                  )}

                  {item.size && (
                    <p style={{ color: "#aaa", margin: "5px 0" }}>
                      Size: {item.size}
                    </p>
                  )}

                  <p style={{ color: "#aaa", margin: "5px 0" }}>
                    Delivery region: {item.delivery}
                  </p>

                  <p style={{ margin: "5px 0" }}>
                    Quantity: {item.quantity}
                  </p>

                  <p style={{ margin: "5px 0" }}>
                    {formatPrice(item.price * item.quantity)}
                  </p>

                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#aaa",
                      textDecoration: "underline",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))
            )}

            <button
              className="solid-button"
              type="button"
              onClick={() => setCartOpen(false)}
              style={{ width: "100%", marginTop: "25px" }}
            >
              CONTINUE SHOPPING
            </button>

            <button
              className="solid-button"
              type="button"
              disabled={items.length === 0}
              onClick={() => router.push("/checkout")}
              style={{ width: "100%", marginTop: "10px" }}
            >
              GO TO CHECKOUT
            </button>
          </aside>
        </div>
      )}
    </>
  );
}
