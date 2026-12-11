import { Link } from "react-router-dom";
import type { Product } from "../types";
import { formatINR } from "../utils/format";
import FishArt from "./FishArt";
import AvailabilityBadge from "./AvailabilityBadge";

export default function ProductCard({ product }: { product: Product }) {
  const off = product.availability === "unavailable";
  return (
    <Link
      to={`/shop/${product.slug}`}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-md ${off ? "opacity-75" : ""}`}
    >
      <FishArt category={product.categorySlug} imageUrl={product.images[0]?.url} alt={product.name} className="aspect-[4/3] w-full" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold leading-snug">{product.name}</h3>
            {product.tamilName && <p className="text-sm text-mute">{product.tamilName}</p>}
          </div>
        </div>
        <AvailabilityBadge status={product.availability} />
        <div className="mt-auto flex items-baseline justify-between pt-2">
          <p className="text-lg font-bold text-ocean-700">
            {formatINR(product.pricePerKg)}<span className="text-sm font-semibold text-mute"> / kg</span>
          </p>
          {product.isDemo && <span className="text-xs text-mute">Demo price</span>}
        </div>
      </div>
    </Link>
  );
}
