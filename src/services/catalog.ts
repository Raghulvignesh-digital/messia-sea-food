import { supabase, productImageUrl } from "../integrations/supabase";
import type { Availability, Category, CleaningOption, Product } from "../types";

interface CategoryRow { id: string; slug: string; name: string; sort_order: number; is_active: boolean }
interface ImageRow { id: string; path: string; alt: string | null; sort_order: number }
interface ProductRow {
  id: string; slug: string; name: string; tamil_name: string | null; category_id: string;
  price_per_kg: number | string; stock_kg: number | string; low_stock_kg: number | string;
  is_available: boolean; is_active: boolean; description: string | null;
  cleaning_options: string[]; is_demo: boolean; product_images: ImageRow[] | null;
}

export function deriveAvailability(isAvailable: boolean, stock: number, low: number): Availability {
  if (!isAvailable || stock <= 0) return "unavailable";
  return stock <= low ? "limited" : "available";
}

/** Customers get active items only. Admin passes true to also see inactive ones. */
export async function fetchCatalog(includeInactive = false): Promise<{ categories: Category[]; products: Product[] }> {
  let cq = supabase.from("categories").select("*").order("sort_order").order("name");
  let pq = supabase.from("products").select("*, product_images(id, path, alt, sort_order)").order("name");
  if (!includeInactive) {
    cq = cq.eq("is_active", true);
    pq = pq.eq("is_active", true);
  }
  const [cr, pr] = await Promise.all([cq, pq]);
  if (cr.error) throw cr.error;
  if (pr.error) throw pr.error;

  const categories: Category[] = (cr.data as CategoryRow[]).map((c) => ({
    id: c.id, slug: c.slug, name: c.name, sortOrder: c.sort_order, isActive: c.is_active,
  }));
  const slugById = new Map(categories.map((c) => [c.id, c.slug]));

  const products: Product[] = (pr.data as ProductRow[]).map((p) => {
    const stock = Number(p.stock_kg);
    const low = Number(p.low_stock_kg);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      tamilName: p.tamil_name ?? undefined,
      categoryId: p.category_id,
      categorySlug: slugById.get(p.category_id) ?? "other",
      pricePerKg: Number(p.price_per_kg),
      stockKg: stock,
      lowStockKg: low,
      isAvailable: p.is_available,
      isActive: p.is_active,
      availability: deriveAvailability(p.is_available, stock, low),
      description: p.description ?? "",
      cleaningOptions: p.cleaning_options as CleaningOption[],
      isDemo: p.is_demo,
      images: [...(p.product_images ?? [])]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((i) => ({ id: i.id, path: i.path, url: productImageUrl(i.path), alt: i.alt ?? p.name })),
    };
  });
  return { categories, products };
}
