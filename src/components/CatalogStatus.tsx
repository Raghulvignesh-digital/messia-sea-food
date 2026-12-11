import { useCatalog } from "../context/CatalogContext";

export default function CatalogStatus() {
  const { error, loading, products } = useCatalog();
  if (error) {
    return <p role="alert" className="mx-auto mt-4 max-w-6xl rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>;
  }
  if (loading) return <p className="mx-auto mt-4 max-w-6xl px-4 text-sm text-mute">Loading today's catch…</p>;
  if (products.length === 0) {
    return <p className="mx-auto mt-4 max-w-6xl rounded-lg bg-ocean-50 px-4 py-3 text-sm">No products are listed yet. Please check back soon.</p>;
  }
  return null;
}
