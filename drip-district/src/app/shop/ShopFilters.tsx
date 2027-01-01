
"use client";

import { useRouter, useSearchParams } from "next/navigation";

export default function ShopFilters({
  category,
  sort,
}: {
  category: string;
  sort: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");

    if (value === "all" || value === "newest") {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    const query = params.toString();
    router.push(query ? `/shop?${query}` : "/shop");
  }

  return (
    <div className="filter-row">
      <select
        aria-label="Category"
        value={category}
        onChange={(e) => updateFilter("category", e.target.value)}
      >
        <option value="all">All categories</option>
        <option value="Mens Clothing">Mens clothing</option>
        <option value="Womens Clothing">Womens clothing</option>
        <option value="Mens Footwear">Mens footwear</option>
        <option value="Womens Footwear">Womens footwear</option>
        <option value="Mens Accessories">Mens accessories</option>
        <option value="Womens Accessories">Womens accessories</option>
        <option value="Electronics">Electronics</option>
        <option value="UK">UK</option>
      </select>

      <select
        aria-label="Sort"
        value={sort}
        onChange={(e) => updateFilter("sort", e.target.value)}
      >
        <option value="newest">Newest first</option>
        <option value="low">Price: low to high</option>
        <option value="high">Price: high to low</option>
      </select>
    </div>
  );
}
