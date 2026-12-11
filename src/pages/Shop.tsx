import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useCatalog } from "../context/CatalogContext";
import ProductCard from "../components/ProductCard";
import CatalogStatus from "../components/CatalogStatus";

type Sort = "default" | "price-asc" | "price-desc";

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const { products, categories, loading, error } = useCatalog();
  const q = params.get("q") ?? "";
  const cat = params.get("cat") ?? "";
  const sort = (params.get("sort") ?? "default") as Sort;
  const onlyAvailable = params.get("avail") === "1";

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = products.filter(
      (p) =>
        (!cat || p.categorySlug === cat) &&
        (!onlyAvailable || p.availability !== "unavailable") &&
        (!needle || p.name.toLowerCase().includes(needle) || (p.tamilName ?? "").includes(needle)),
    );
    if (sort === "price-asc") out = [...out].sort((a, b) => a.pricePerKg - b.pricePerKg);
    if (sort === "price-desc") out = [...out].sort((a, b) => b.pricePerKg - a.pricePerKg);
    return out;
  }, [products, q, cat, sort, onlyAvailable]);

  const chip = (active: boolean) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-bold ${active ? "border-ocean-700 bg-ocean-700 text-white" : "border-line bg-white text-ink hover:border-ocean-600"}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold text-ocean-900">Fresh seafood</h1>
      {products.some((p) => p.isDemo) && (
        <p className="mt-1 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Sample catalogue: prices and availability are demo values until the shop owner sets real ones.
        </p>
      )}
      <CatalogStatus />

      <div className="mt-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Categories">
        <button type="button" className={chip(!cat)} onClick={() => update("cat", "")}>All</button>
        {categories.map((c) => (
          <button key={c.id} type="button" className={chip(cat === c.slug)} onClick={() => update("cat", c.slug)}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <div>
          <label htmlFor="sort" className="mr-2 text-sm font-semibold text-mute">Sort by</label>
          <select id="sort" value={sort} onChange={(e) => update("sort", e.target.value === "default" ? "" : e.target.value)} className="rounded-lg border border-line bg-white px-3 py-2 text-sm">
            <option value="default">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={onlyAvailable} onChange={(e) => update("avail", e.target.checked ? "1" : "")} className="h-4 w-4 accent-[#0a5c8a]" />
          Available only
        </label>
        {q && (
          <button type="button" onClick={() => update("q", "")} className="text-sm font-bold text-ocean-700 hover:underline">
            Clear search "{q}"
          </button>
        )}
      </div>

      {!loading && !error && products.length > 0 && list.length === 0 && (
        <p className="mt-10 rounded-2xl bg-ocean-50 p-6 text-center">Nothing matches your search. Try another name or clear the filters.</p>
      )}
      <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {list.map((p) => (
          <li key={p.id}><ProductCard product={p} /></li>
        ))}
      </ul>
    </div>
  );
}
