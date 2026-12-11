import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { cleaningLabels } from "../data/catalog";
import { useCatalog } from "../context/CatalogContext";
import { useCart } from "../context/CartContext";
import FishArt from "../components/FishArt";
import AvailabilityBadge from "../components/AvailabilityBadge";
import QuantityStepper from "../components/QuantityStepper";
import { formatINR } from "../utils/format";
import type { CleaningOption } from "../types";

export default function ProductDetail() {
  const { id: slug = "" } = useParams();
  const { getBySlug, loading } = useCatalog();
  const product = getBySlug(slug);
  const { add } = useCart();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);
  const [cleaning, setCleaning] = useState<CleaningOption>("cleaned");

  if (!product && loading) return <p className="px-4 py-16 text-center text-mute">Loading…</p>;

  if (!product) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">We couldn't find that product</h1>
        <Link to="/shop" className="mt-4 inline-block font-bold text-ocean-700 underline">Back to shop</Link>
      </div>
    );
  }

  const options = product.cleaningOptions;
  const chosen = options.includes(cleaning) ? cleaning : options[0];
  const off = product.availability === "unavailable";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link to="/shop" className="inline-flex items-center gap-1 text-sm font-bold text-ocean-700">
        <ChevronLeft size={18} aria-hidden /> All seafood
      </Link>

      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <FishArt category={product.categorySlug} imageUrl={product.images[0]?.url} alt={product.name} className="aspect-[4/3] w-full rounded-3xl" />

        <div>
          <h1 className="text-3xl font-bold text-ocean-900">{product.name}</h1>
          {product.tamilName && <p className="text-mute">{product.tamilName}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <AvailabilityBadge status={product.availability} />
            {product.isDemo && <span className="text-xs text-mute">Demo price and availability</span>}
          </div>
          <p className="mt-4 text-3xl font-bold text-ocean-700">
            {formatINR(product.pricePerKg)}<span className="text-base font-semibold text-mute"> / kg</span>
          </p>
          <p className="mt-4 text-mute">{product.description}</p>

          <fieldset className="mt-6">
            <legend className="font-bold">How should we prepare it?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {options.map((o) => (
                <label
                  key={o}
                  className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-bold ${chosen === o ? "border-ocean-700 bg-ocean-50 text-ocean-700" : "border-line"}`}
                >
                  <input type="radio" name="cleaning" value={o} checked={chosen === o} onChange={() => setCleaning(o)} className="sr-only" />
                  {cleaningLabels[o]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6">
            <p className="mb-2 font-bold">Quantity</p>
            <QuantityStepper value={qty} onChange={setQty} label="Quantity in kilograms" />
            <p className="mt-2 text-sm text-mute">Estimated total: {formatINR(product.pricePerKg * qty)}</p>
          </div>

          <button
            type="button"
            disabled={off}
            onClick={() => {
              add(product.id, qty, chosen);
              navigate("/cart");
            }}
            className="mt-6 w-full rounded-full bg-ocean-700 px-6 py-3 font-bold text-white hover:bg-ocean-900 disabled:cursor-not-allowed disabled:bg-slate-300 md:w-auto"
          >
            {off ? "Currently unavailable" : "Add to cart"}
          </button>
          <p className="mt-3 text-sm text-mute">
            Final weight and price may differ slightly after cleaning. We confirm any change with you first.
          </p>
        </div>
      </div>
    </div>
  );
}
