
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
        <option value="Clothing">Clothing</option>
        <option value="Electronics">Electronics</option>
        <option value="Accessories">Accessories</option>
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
