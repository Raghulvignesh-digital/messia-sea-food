import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import type { Category, Product } from "../../types";
import { fetchCatalog } from "../../services/catalog";
import { setProductFlags } from "../../services/admin";
import { errorMessage } from "../../utils/errors";
import { formatINR, formatKg } from "../../utils/format";
import FishArt from "../../components/FishArt";
import ProductForm from "./ProductForm";

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchCatalog(true);
      setProducts(data.products);
      setCategories(data.categories);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const flag = async (id: string, flags: { is_available?: boolean; is_active?: boolean }) => {
    try {
      await setProductFlags(id, flags);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  if (editing) {
    return (
      <ProductForm
        product={editing === "new" ? null : editing}
        categories={categories}
        onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          void load();
        }}
      />
    );
  }

  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? "";

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ocean-900">Products</h1>
        <button type="button" onClick={() => setEditing("new")} className="inline-flex items-center gap-1 rounded-full bg-ocean-700 px-5 py-2.5 font-bold text-white">
          <Plus size={18} aria-hidden /> Add product
        </button>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {loading && <p className="mt-4 text-mute">Loading products…</p>}
      {!loading && products.length === 0 && !error && <p className="mt-4 rounded-xl bg-white p-6 text-center">No products yet. Click Add product to create the first one.</p>}

      <ul className="mt-4 space-y-3">
        {products.map((p) => {
          const low = p.stockKg <= p.lowStockKg;
          return (
            <li key={p.id} className={`flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-3 ${p.isActive ? "" : "opacity-60"}`}>
              <FishArt category={p.categorySlug} imageUrl={p.images[0]?.url} alt={p.name} className="h-16 w-16 rounded-xl" />
              <div className="min-w-40 flex-1">
                <p className="font-bold">{p.name} {p.isDemo && <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900">Demo</span>}</p>
                <p className="text-sm text-mute">{catName(p.categoryId)} · {formatINR(p.pricePerKg)}/kg</p>
              </div>
              <p className={`text-sm font-bold ${low ? "text-amber-700" : ""}`}>
                Stock {formatKg(p.stockKg)}{low && p.stockKg > 0 ? " (low)" : ""}{p.stockKg <= 0 ? " (out)" : ""}
              </p>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={p.isAvailable} onChange={(e) => void flag(p.id, { is_available: e.target.checked })} className="h-4 w-4" />
                Available
              </label>
              <button type="button" onClick={() => setEditing(p)} className="inline-flex items-center gap-1 rounded-full border border-line px-4 py-2 text-sm font-bold"><Pencil size={14} aria-hidden /> Edit</button>
              <button type="button" onClick={() => void flag(p.id, { is_active: !p.isActive })} className="text-sm font-bold text-ocean-700 hover:underline">
                {p.isActive ? "Hide from shop" : "Show in shop"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
