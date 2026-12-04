
import { supabase } from "./supabase";
import { mapProduct } from "./map-product";

export async function getRelatedProducts(
  category: string,
  currentId: number
) {
  if (!category) return [];

  const { data, error } = await supabase
    .from("products")
    .select(`
      *,
      categories!inner(name)
    `)
    .eq("is_published", true)
    .eq("categories.name", category)
    .neq("id", currentId)
    .limit(4);

  if (error) {
    console.error("Related products error:", error);
    return [];
  }

  return (data ?? []).map((product) => ({
    ...mapProduct(product),
    category: product.categories?.name ?? "",
  }));
}
