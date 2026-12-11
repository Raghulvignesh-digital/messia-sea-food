import { useState, type FormEvent } from "react";
import { trackOrder, type TrackedOrder } from "../services/orders";
import { formatINR } from "../utils/format";
import { errorMessage } from "../utils/errors";

const statusText: Record<string, string> = {
  pending: "Received",
  confirmed: "Confirmed",
  preparing: "Being cleaned and packed",
  ready_for_dispatch: "Ready for dispatch",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const paymentText: Record<string, string> = {
  unpaid: "Pay on delivery",
  pending_verification: "UPI payment being verified",
  paid: "Paid",
  failed: "Payment failed",
};

export default function Track() {
  const [orderNumber, setOrderNumber] = useState("");
  const [mobile, setMobile] = useState("");
  const [result, setResult] = useState<TrackedOrder | null>(null);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSearched(false);
    try {
      setResult(await trackOrder(orderNumber.trim(), mobile.replace(/\D/g, "")));
      setSearched(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl font-bold text-ocean-900">Track your order</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-bold">Order number
          <input className="mt-1 w-full rounded-lg border border-line px-3 py-2" placeholder="MSF…" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} required />
        </label>
        <label className="block text-sm font-bold">Mobile number used to order
          <input className="mt-1 w-full rounded-lg border border-line px-3 py-2" inputMode="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
        </label>
        <button type="submit" disabled={busy} className="w-full rounded-full bg-ocean-700 px-6 py-3 font-bold text-white disabled:bg-slate-300">
          {busy ? "Checking…" : "Check status"}
        </button>
      </form>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {searched && !result && <p className="mt-4 text-mute">No order found with that number and mobile.</p>}
      {result && (
        <dl className="mt-6 space-y-2 rounded-2xl bg-ocean-50 p-5 text-sm">
          <div className="flex justify-between"><dt>Order</dt><dd className="font-bold">{result.order_number}</dd></div>
          <div className="flex justify-between"><dt>Status</dt><dd>{statusText[result.status] ?? result.status}</dd></div>
          <div className="flex justify-between"><dt>Payment</dt><dd>{paymentText[result.payment_status] ?? result.payment_status}</dd></div>
          <div className="flex justify-between"><dt>Total</dt><dd>{formatINR(result.total)}</dd></div>
        </dl>
      )}
    </div>
  );
}
