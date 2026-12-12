import { Link } from "react-router-dom";
import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { ShoppingBag, X } from "lucide-react";
import type { Product } from "../types";
import { formatINR } from "../utils/format";
import { cleaningLabels } from "../data/catalog";
import type { CleaningOption } from "../types";
import FishArt from "./FishArt";
import AvailabilityBadge from "./AvailabilityBadge";
import { useCart } from "../context/CartContext";
import QuantityStepper from "./QuantityStepper";

export default function ProductCard({ product }: { product: Product }) {
  const off = product.availability === "unavailable";
  const { add } = useCart();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [cleaning, setCleaning] = useState<CleaningOption>(
    product.cleaningOptions.includes("cleaned") ? "cleaned" : product.cleaningOptions[0],
  );

  const addToCart = () => {
    if (off) return;
    add(product.id, qty, cleaning);
    setOpen(false);
  };

  return (
    <article className={`group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-md ${off ? "opacity-75" : ""}`}>
      <Link to={`/shop/${product.slug}`} aria-label={`View ${product.name}`}>
        <FishArt category={product.categorySlug} imageUrl={product.images[0]?.url} alt={product.name} className="aspect-[4/3] w-full" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link to={`/shop/${product.slug}`} className="text-base font-bold leading-snug hover:underline">{product.name}</Link>
            {product.tamilName && <p className="text-sm text-mute">{product.tamilName}</p>}
          </div>
        </div>
        <AvailabilityBadge status={product.availability} />
        <div className="mt-auto flex items-baseline justify-between pt-2">
          <p className="text-lg font-bold text-ocean-700">
            {formatINR(product.pricePerKg)}<span className="text-sm font-semibold text-mute"> / kg</span>
          </p>
        </div>
        <button
          type="button"
          disabled={off}
          onClick={() => setOpen(true)}
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ocean-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-ocean-900 disabled:cursor-not-allowed disabled:bg-slate-300"
          aria-live="polite"
        >
          <ShoppingBag size={16} aria-hidden />
          {off ? "Unavailable" : "Add to cart"}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end bg-slate-950/40 sm:items-center sm:justify-center" role="dialog" aria-modal="true" aria-labelledby={`add-${product.id}`}>
          <button type="button" aria-label="Close" className="absolute inset-0" onClick={() => setOpen(false)} />
          <div className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] sm:max-w-lg sm:rounded-3xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-4 py-3">
              <h2 id={`add-${product.id}`} className="text-lg font-bold text-ocean-900">{product.name}</h2>
              <button type="button" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100" aria-label="Close">
                <X size={18} aria-hidden />
              </button>
            </div>
            <div className="p-4">
              <div className="flex items-start gap-4">
                <FishArt category={product.categorySlug} imageUrl={product.images[0]?.url} alt={product.name} className="h-24 w-24 shrink-0 rounded-2xl" />
                <div>
                  <AvailabilityBadge status={product.availability} />
                  <p className="mt-2 text-2xl font-bold text-ocean-700">
                    {formatINR(product.pricePerKg)}<span className="text-sm font-semibold text-mute"> / kg</span>
                  </p>
                  {product.tamilName && <p className="mt-1 text-sm text-mute">{product.tamilName}</p>}
                </div>
              </div>

              <fieldset className="mt-5">
                <legend className="font-bold">How should we prepare it?</legend>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {product.cleaningOptions.map((option) => (
                    <label
                      key={option}
                      className={`cursor-pointer rounded-xl border px-3 py-3 text-center text-sm font-bold ${cleaning === option ? "border-ocean-700 bg-ocean-50 text-ocean-700" : "border-line"}`}
                    >
                      <input type="radio" name={`cleaning-${product.id}`} value={option} checked={cleaning === option} onChange={() => setCleaning(option)} className="sr-only" />
                      {cleaningLabels[option]}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="font-bold">Quantity</p>
                <QuantityStepper value={qty} onChange={setQty} label={`Quantity of ${product.name}`} />
              </div>

              <button type="button" onClick={addToCart} className="mt-5 w-full rounded-full bg-fresh-600 px-5 py-3.5 font-bold text-white">
                Add to cart · {formatINR(product.pricePerKg * qty)}
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
