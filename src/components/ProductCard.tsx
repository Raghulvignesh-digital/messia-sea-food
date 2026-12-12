import { Link } from "react-router-dom";
import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import type { Product } from "../types";
import { formatINR } from "../utils/format";
import FishArt from "./FishArt";
import AvailabilityBadge from "./AvailabilityBadge";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }: { product: Product }) {
  const off = product.availability === "unavailable";
  const { add } = useCart();
  const [added, setAdded] = useState(false);

  const addToCart = () => {
    if (off) return;
    add(product.id, 1, product.cleaningOptions.includes("cleaned") ? "cleaned" : product.cleaningOptions[0]);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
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
          onClick={addToCart}
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ocean-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-ocean-900 disabled:cursor-not-allowed disabled:bg-slate-300"
          aria-live="polite"
        >
          <ShoppingBag size={16} aria-hidden />
          {off ? "Unavailable" : added ? "Added!" : "Add to cart"}
        </button>
      </div>
    </article>
  );
}
