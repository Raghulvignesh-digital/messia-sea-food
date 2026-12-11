import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Category, Product } from "../types";
import { fetchCatalog } from "../services/catalog";
import { isSupabaseConfigured } from "../integrations/supabase";
import { errorMessage } from "../utils/errors";

interface CatalogApi {
  products: Product[];
  categories: Category[];
  loading: boolean;
  error: string | null;
  getById: (id: string) => Product | undefined;
  getBySlug: (slug: string) => Product | undefined;
  reload: () => Promise<void>;
}

const CatalogContext = createContext<CatalogApi | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setError("The store is not connected yet. Add the Supabase details to the .env file.");
      setLoading(false);
      return;
    }
    try {
      const data = await fetchCatalog(false);
      setProducts(data.products);
      setCategories(data.categories);
      setError(null);
    } catch (e) {
      setError(`We couldn't load the catalogue. ${errorMessage(e)}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const value = useMemo<CatalogApi>(
    () => ({
      products,
      categories,
      loading,
      error,
      getById: (id) => products.find((p) => p.id === id),
      getBySlug: (slug) => products.find((p) => p.slug === slug),
      reload,
    }),
    [products, categories, loading, error, reload],
  );
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used inside CatalogProvider");
  return ctx;
}
