"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

type Item = {
  id: string; title: string; price: number; quantity: number;
  delivery: "UK" | "CHINA"; colour?: string; size?: string; image?: string;
};
type CartContextType = {
  items: Item[]; count: number; add: (item: Item) => void;
  remove: (id: string) => void; clear: () => void; replace: (items: Item[]) => void;
};
const Ctx = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem("dd_cart") || "[]")); }
    catch { setItems([]); }
  }, []);
  useEffect(() => { localStorage.setItem("dd_cart", JSON.stringify(items)); }, [items]);

  const value = useMemo(() => ({
    items,
    count: items.reduce((n, item) => n + item.quantity, 0),
    add: (item: Item) => {
      try {
        if (localStorage.getItem("dd_analytics_consent") === "yes") {
          let visitorId = localStorage.getItem("dd_visitor_id");
          if (!visitorId) { visitorId = crypto.randomUUID(); localStorage.setItem("dd_visitor_id", visitorId); }
          fetch("/api/analytics/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "ADD_TO_CART", visitorId, productId: item.id }) }).catch(() => {});
        }
      } catch {}
      setItems((old) => {
        const found = old.find((x) => x.id === item.id);
        return found ? old.map((x) => x.id === item.id ? { ...x, quantity: x.quantity + item.quantity } : x) : [...old, item];
      });
    },
    remove: (id: string) => setItems((old) => old.filter((x) => x.id !== id)),
    clear: () => setItems([]),
    replace: (nextItems: Item[]) => setItems(nextItems),
  }), [items]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
