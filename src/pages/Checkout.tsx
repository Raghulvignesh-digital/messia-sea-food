import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { fetchDeliveryAreas, fetchUpiId, placeOrder, type DeliveryArea } from "../services/orders";
import { formatINR } from "../utils/format";
import { errorMessage } from "../utils/errors";
import { MapPin, Navigation } from "lucide-react";

const FREE_DELIVERY_ABOVE = 999;

interface FormState {
  customer_name: string;
  mobile: string;
  alt_mobile: string;
  area_id: string;
  address: string;
  landmark: string;
  instructions: string;
  upi_reference: string;
}

const emptyForm: FormState = {
  customer_name: "", mobile: "", alt_mobile: "", area_id: "",
  address: "", landmark: "", instructions: "", upi_reference: "",
};

const input = "mt-1 w-full rounded-lg border border-line bg-white px-3 py-2";

export default function Checkout() {
  const { lines, subtotal, remove } = useCart();
  const navigate = useNavigate();
  const [areas, setAreas] = useState<DeliveryArea[]>([]);
  const [upiId, setUpiId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [method, setMethod] = useState<"cod" | "upi">("cod");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [capturingLocation, setCapturingLocation] = useState(false);

  useEffect(() => {
    fetchDeliveryAreas().then(setAreas).catch((e) => setLoadError(errorMessage(e)));
    fetchUpiId().then(setUpiId).catch(() => setUpiId(null));
  }, []);

  const set = (k: keyof FormState) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  // Hooks must run before this early return.
  if (lines.length === 0) return <Navigate to="/cart" replace />;

  const area = areas.find((a) => a.id === form.area_id);
  const delivery = area ? (subtotal >= FREE_DELIVERY_ABOVE ? 0 : area.delivery_charge) : 0;
  const total = subtotal + delivery;
  const belowMin = !!area && subtotal < area.min_order;
  const hasUnavailable = lines.some((l) => l.unavailable);

  function captureLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("GPS is not supported by this browser.");
      return;
    }
    setCapturingLocation(true);
    setLocationStatus(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setLocationStatus("Current location captured.");
        setCapturingLocation(false);
      },
      (failure) => {
        setLocationStatus(failure.code === 1
          ? "Location permission was denied. Enable it in browser settings."
          : "Could not get your location. Try again.");
        setCapturingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const mobile = form.mobile.replace(/\D/g, "");
    if (!form.customer_name.trim()) return setError("Please enter your name.");
    if (mobile.length !== 10) return setError("Enter a 10-digit mobile number.");
    if (!area) return setError("Please choose your delivery area.");
    if (!form.address.trim()) return setError("Please enter your delivery address.");
    if (belowMin) return setError(`The minimum order for ${area.name} is ${formatINR(area.min_order)}.`);
    if (method === "upi" && !form.upi_reference.trim()) return setError("After you pay, enter the UPI transaction reference (UTR).");

    setSubmitting(true);
    try {
      const placed = await placeOrder({
        customer_name: form.customer_name.trim(),
        mobile,
        alt_mobile: form.alt_mobile.replace(/\D/g, "") || undefined,
        address: form.address.trim(),
        area_id: area.id,
        landmark: form.landmark.trim() || undefined,
        instructions: form.instructions.trim() || undefined,
        payment_method: method,
        upi_reference: method === "upi" ? form.upi_reference.trim() : undefined,
        latitude: location?.latitude,
        longitude: location?.longitude,
        location_accuracy_m: location?.accuracy,
        items: lines.map((l) => ({ slug: l.slug, qty_kg: l.qtyKg, cleaning: l.cleaning })),
      });
      lines.forEach((l) => remove(l.productId, l.cleaning));
      navigate(`/order/${placed.order_number}`, {
        state: { ...placed, customer_name: form.customer_name.trim(), mobile },
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_340px]">
      <form id="checkout-form" onSubmit={onSubmit} className="space-y-6">
        <h1 className="text-3xl font-bold text-ocean-900">Checkout</h1>
        {loadError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError}</p>}

        <fieldset className="space-y-3">
          <legend className="text-lg font-bold">Your details</legend>
          <label className="block text-sm font-bold">Full name
            <input className={input} value={form.customer_name} onChange={set("customer_name")} required />
          </label>
          <label className="block text-sm font-bold">Mobile number
            <input className={input} inputMode="tel" placeholder="10-digit number" value={form.mobile} onChange={set("mobile")} required />
          </label>
          <label className="block text-sm font-bold">Alternate number (optional)
            <input className={input} inputMode="tel" value={form.alt_mobile} onChange={set("alt_mobile")} />
          </label>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-lg font-bold">Delivery</legend>
          <label className="block text-sm font-bold">Area
            <select className={input} value={form.area_id} onChange={set("area_id")} required>
              <option value="">Choose your area</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </label>
          {area && (
            <p className="text-sm text-mute">
              Delivery {formatINR(area.delivery_charge)} · Minimum order {formatINR(area.min_order)} · {area.delivery_window}
            </p>
          )}
          <div className="rounded-lg border border-line p-3">
            <button
              type="button"
              onClick={captureLocation}
              disabled={capturingLocation}
              className="inline-flex items-center gap-2 rounded-full bg-fresh-600 px-4 py-2 text-sm font-bold text-white disabled:bg-slate-300"
            >
              {location ? <Navigation size={16} aria-hidden /> : <MapPin size={16} aria-hidden />}
              {capturingLocation ? "Getting location…" : location ? "Update current location" : "Use my current location"}
            </button>
            {locationStatus && <p className="mt-2 text-sm text-mute">{locationStatus}</p>}
            {location && (
              <a
                href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 block text-sm font-bold text-ocean-700 hover:underline"
              >
                View captured pin on Google Maps
              </a>
            )}
          </div>
          <label className="block text-sm font-bold">Address
            <textarea className={input} rows={3} value={form.address} onChange={set("address")} required />
          </label>
          <label className="block text-sm font-bold">Landmark (optional)
            <input className={input} value={form.landmark} onChange={set("landmark")} />
          </label>
          <label className="block text-sm font-bold">Instructions (optional)
            <input className={input} value={form.instructions} onChange={set("instructions")} />
          </label>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-lg font-bold">Payment</legend>
          <label className="flex items-center gap-2 rounded-lg border border-line p-3">
            <input type="radio" name="method" checked={method === "cod"} onChange={() => setMethod("cod")} />
            Cash on delivery
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-line p-3">
            <input type="radio" name="method" checked={method === "upi"} onChange={() => setMethod("upi")} />
            UPI
          </label>
          {method === "upi" && (
            <div className="rounded-lg bg-ocean-50 p-4 text-sm">
              <p>Pay <strong>{formatINR(total)}</strong> to UPI ID <strong>{upiId ?? "(not set)"}</strong> in your UPI app, then enter the transaction reference (UTR) below.</p>
              <label className="mt-3 block font-bold">UPI transaction reference
                <input className={input} value={form.upi_reference} onChange={set("upi_reference")} />
              </label>
            </div>
          )}
        </fieldset>

        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </form>

      <aside className="h-fit rounded-2xl bg-ocean-50 p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold">Order summary</h2>
        <ul className="mt-3 space-y-1 text-sm">
          {lines.map((l) => (
            <li key={`${l.productId}:${l.cleaning}`} className="flex justify-between gap-2">
              <span>{l.name} · {l.qtyKg} kg</span>
              <span>{formatINR(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatINR(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd>{area ? (delivery === 0 ? "Free" : formatINR(delivery)) : "Choose an area"}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-bold text-ocean-700">{formatINR(total)}</dd></div>
        </dl>
        <p className="mt-2 text-xs text-mute">Free delivery above {formatINR(FREE_DELIVERY_ABOVE)}. Final weight and price may vary slightly after cleaning. Stock is checked when you place the order.</p>
        {hasUnavailable && <p className="mt-3 text-sm font-bold text-red-700">Remove unavailable items from your cart first.</p>}
        <button
          type="submit"
          form="checkout-form"
          disabled={submitting || hasUnavailable || belowMin}
          className="mt-4 w-full rounded-full bg-ocean-700 px-6 py-3 font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {submitting ? "Placing order…" : "Place order"}
        </button>
      </aside>
    </div>
  );
}
