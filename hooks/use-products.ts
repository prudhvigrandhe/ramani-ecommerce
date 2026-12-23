
"use client";

import { useEffect, useMemo, useState } from "react";
import { Product } from "@/lib/types";

export function useProducts(
  initialCategory: string = "All",
  initialSearch: string = ""
) {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchState, setSearchState] = useState({
    source: initialSearch,
    value: initialSearch,
  });

  const [categoryState, setCategoryState] = useState({
    source: initialCategory,
    value: initialCategory,
  });

  const [sort, setSort] = useState("Newest");

  // Use the latest URL-provided values when the props change.
  const search =
    searchState.source === initialSearch
      ? searchState.value
      : initialSearch;

  const category =
    categoryState.source === initialCategory
      ? categoryState.value
      : initialCategory;

  function setSearch(value: string) {
    setSearchState({
      source: initialSearch,
      value,
    });
  }

  function setCategory(value: string) {
    setCategoryState({
      source: initialCategory,
      value,
    });
  }

  useEffect(() => {
    async function fetchProducts() {
      try {
        setError("");

        const res = await fetch("/api/products");

        if (!res.ok) {
          throw new Error("Failed to load products.");
        }

        const data: Product[] = await res.json();

        setAllProducts(data);
      } catch (err) {
        console.error(err);
        setError("Unable to load products. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    let data = [...allProducts];

    if (search.trim()) {
      const term = search.trim().toLowerCase();

      data = data.filter(
        (product) =>
          product.name.toLowerCase().includes(term) ||
          product.category.toLowerCase().includes(term) ||
          product.description.toLowerCase().includes(term)
      );
    }

    if (category.toLowerCase() !== "all") {
      data = data.filter(
        (product) =>
          product.category.toLowerCase() ===
          category.toLowerCase()
      );
    }

    switch (sort) {
      case "Price: Low to High":
        data.sort((a, b) => a.price - b.price);
        break;

      case "Price: High to Low":
        data.sort((a, b) => b.price - a.price);
        break;

      case "Popularity":
        data.sort((a, b) => b.rating - a.rating);
        break;
    }

    return data;
  }, [allProducts, search, category, sort]);

  return {
    products: filteredProducts,
    loading,
    error,
    search,
    setSearch,
    category,
    setCategory,
    sort,
    setSort,
  };
}
