import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { cleaningLabels } from "../data/catalog";
import { useCatalog } from "../context/CatalogContext";
import QuantityStepper from "../components/QuantityStepper";
import { formatINR } from "../utils/format";
import type { CleaningOption } from "../types";

export default function Cart() {
  const { lines, subtotal, setQty, setCleaning, remove } = useCart();
  const { loading } = useCatalog();
  const hasUnavailable = lines.some((l) => l.unavailable);

  if (lines.length === 0 && loading) return <p className="px-4 py-16 text-center text-mute">Loading your cart…</p>;

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-ocean-900">Your cart is empty</h1>
        <p className="mt-2 text-mute">Pick today's fish and it will appear here.</p>
        <Link to="/shop" className="mt-6 inline-block rounded-full bg-ocean-700 px-6 py-3 font-bold text-white">Browse seafood</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_340px]">
      <div>
        <h1 className="text-3xl font-bold text-ocean-900">Your cart</h1>
        <ul className="mt-5 space-y-4">
          {lines.map((l) => {
            const options = l.cleaningOptions;
            const key = `${l.productId}:${l.cleaning}`;
            return (
              <li key={key} className="rounded-2xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link to={`/shop/${l.slug}`} className="font-bold hover:underline">{l.name}</Link>
                    <p className="text-sm text-mute">{formatINR(l.pricePerKg)} / kg</p>
                    {l.unavailable && <p className="mt-1 text-sm font-bold text-red-700">No longer available. Remove it to continue.</p>}
                  </div>
                  <p className="font-bold text-ocean-700">{formatINR(l.lineTotal)}</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <QuantityStepper value={l.qtyKg} onChange={(n) => setQty(l.productId, l.cleaning, n)} label={`Quantity of ${l.name}`} />
                  <div>
                    <label htmlFor={`c-${key}`} className="sr-only">Preparation for {l.name}</label>
                    <select
                      id={`c-${key}`}
                      value={l.cleaning}
                      onChange={(e) => setCleaning(l.productId, l.cleaning, e.target.value as CleaningOption)}
                      className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
                    >
                      {options.map((o) => <option key={o} value={o}>{cleaningLabels[o]}</option>)}
                    </select>
                  </div>
                  <button type="button" onClick={() => remove(l.productId, l.cleaning)} className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-red-700" aria-label={`Remove ${l.name}`}>
                    <Trash2 size={16} aria-hidden /> Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        <Link to="/shop" className="mt-5 inline-block font-bold text-ocean-700 hover:underline">Continue shopping</Link>
      </div>

      <aside className="h-fit rounded-2xl bg-ocean-50 p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold">Order summary</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-bold">{formatINR(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd className="text-mute">Set by your area at checkout</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">Estimated total</dt><dd className="font-bold text-ocean-700">{formatINR(subtotal)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-mute">
          Fish is sold by weight. The final weight and price may vary slightly after cleaning, and we ask for your agreement before confirming any change.
        </p>
        {hasUnavailable ? (
          <p className="mt-4 text-sm font-bold text-red-700">Remove unavailable items to continue.</p>
        ) : (
          <Link to="/checkout" className="mt-4 block rounded-full bg-ocean-700 px-6 py-3 text-center font-bold text-white">Checkout</Link>
        )}
        <p className="mt-2 text-xs text-mute">Delivery charge is set by your area at checkout.</p>
      </aside>
    </div>
  );
}
