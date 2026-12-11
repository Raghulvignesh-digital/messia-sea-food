import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Fish, Scissors, Truck, MessageCircle, Shell, Waves } from "lucide-react";
import { useCatalog } from "../context/CatalogContext";
import CatalogStatus from "../components/CatalogStatus";
import ProductCard from "../components/ProductCard";
import AvailabilityBadge from "../components/AvailabilityBadge";
import { formatINR, whatsappLink, whatsappLinkForNumber } from "../utils/format";
import { fetchWhatsappNumber } from "../services/orders";

export default function Home() {
  const { products, categories } = useCatalog();
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);
  const today = products.filter((p) => p.availability !== "unavailable");
  useEffect(() => {
    void fetchWhatsappNumber().then(setWhatsappNumber).catch(() => setWhatsappNumber(null));
  }, []);
  const wa = whatsappLinkForNumber(whatsappNumber, "Hi Messia Sea Food, I'd like to place an order.")
    ?? whatsappLink("Hi Messia Sea Food, I'd like to place an order.");

  return (
    <>
      <CatalogStatus />
      {/* Hero: the catch board is the memorable element */}
      <section className="bg-ocean-50">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-16">
          <div>
            <h1 className="text-4xl font-bold leading-tight text-ocean-900 md:text-5xl">
              Fresh Fish. Fresh Delivery.
            </h1>
            <p className="mt-4 max-w-md text-lg text-mute">
              Bought at Kasimedu, cleaned and cut the way you like, and brought to your door in Chennai.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/shop" className="rounded-full bg-ocean-700 px-6 py-3 font-bold text-white hover:bg-ocean-900">
                Shop today's catch
              </Link>
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-fresh-600 px-6 py-3 font-bold text-fresh-700 hover:bg-fresh-50">
                  <MessageCircle size={18} aria-hidden /> Order on WhatsApp
                </a>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-ocean-900">
                <Waves size={20} className="text-ocean-600" aria-hidden /> Today's catch board
              </h2>
              {products.some((p) => p.isDemo) && <span className="text-xs text-mute">Demo data</span>}
            </div>
            <ul className="mt-3 divide-y divide-line">
              {products.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link to={`/shop/${p.slug}`} className="flex items-center justify-between gap-3 py-3">
                    <span className="font-semibold">{p.name}</span>
                    <span className="flex items-center gap-3">
                      <span className="hidden sm:inline"><AvailabilityBadge status={p.availability} /></span>
                      <span className="text-sm font-bold text-ocean-700">{formatINR(p.pricePerKg)}/kg</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12">
        <h2 className="text-2xl font-bold text-ocean-900">Shop by category</h2>
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                to={`/shop?cat=${c.slug}`}
                className="flex h-full flex-col items-center gap-2 rounded-2xl border border-line p-4 text-center hover:border-ocean-600 hover:bg-ocean-50"
              >
                {c.slug === "sea-fish" || c.slug === "freshwater-fish" ? <Fish className="text-ocean-600" aria-hidden /> : <Shell className="text-fresh-600" aria-hidden />}
                <span className="text-sm font-bold">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-bold text-ocean-900">Fresh today</h2>
          <Link to="/shop" className="text-sm font-bold text-ocean-700 hover:underline">See all seafood</Link>
        </div>
        <ul className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {today.slice(0, 4).map((p) => (
            <li key={p.id}><ProductCard product={p} /></li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12">
        <h2 className="text-2xl font-bold text-ocean-900">Why Messia Sea Food</h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          <li className="rounded-2xl bg-ocean-50 p-5">
            <Fish className="text-ocean-700" aria-hidden />
            <h3 className="mt-3 text-lg font-bold">Bought fresh at Kasimedu</h3>
            <p className="mt-1 text-mute">We pick our fish at Chennai's Kasimedu market, so what you order is what we bought that day.</p>
          </li>
          <li className="rounded-2xl bg-fresh-50 p-5">
            <Scissors className="text-fresh-700" aria-hidden />
            <h3 className="mt-3 text-lg font-bold">Cleaned and cut your way</h3>
            <p className="mt-1 text-mute">Choose whole, cleaned or sliced for each item. Some products also offer custom cutting.</p>
          </li>
          <li className="rounded-2xl bg-ocean-50 p-5">
            <Truck className="text-ocean-700" aria-hidden />
            <h3 className="mt-3 text-lg font-bold">Delivered to selected areas</h3>
            <p className="mt-1 text-mute">We deliver to chosen parts of Chennai. Your area is checked when you check out.</p>
          </li>
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12">
        <div className="rounded-3xl bg-ocean-900 p-6 text-ocean-100 md:p-10">
          <h2 className="text-2xl font-bold text-white">Sold by weight, priced fairly</h2>
          <p className="mt-3 max-w-2xl">
            Fish is weighed after cleaning, so the final weight and price can differ slightly from your order.
            If the price changes, we ask for your agreement before we confirm it.
          </p>
        </div>
      </section>
    </>
  );
}
