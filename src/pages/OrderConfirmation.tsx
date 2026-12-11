import { Link, useLocation, useParams } from "react-router-dom";
import { formatINR } from "../utils/format";
import type { PlacedOrder } from "../services/orders";

interface ConfirmState extends PlacedOrder {
  customer_name: string;
  mobile: string;
}

export default function OrderConfirmation() {
  const { orderNumber } = useParams();
  const state = useLocation().state as ConfirmState | null;

  if (!state || state.order_number !== orderNumber) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-ocean-900">Order {orderNumber}</h1>
        <p className="mt-2 text-mute">To check this order, use your order number and mobile number.</p>
        <Link to="/track" className="mt-6 inline-block rounded-full bg-ocean-700 px-6 py-3 font-bold text-white">Track an order</Link>
      </div>
    );
  }

  const method = state.payment_method === "upi" ? "UPI (we'll verify your payment)" : "Cash on delivery";
  const message = `Hi, I've placed order ${state.order_number} for ${formatINR(state.total)} (${method}). Name: ${state.customer_name}, mobile: ${state.mobile}.`;
  const whatsapp = state.whatsapp_number ? `https://wa.me/${state.whatsapp_number}?text=${encodeURIComponent(message)}` : null;

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-3xl font-bold text-ocean-900">Thank you, {state.customer_name}</h1>
      <p className="mt-2 text-mute">Your order <strong>{state.order_number}</strong> has been received.</p>
      <dl className="mt-6 space-y-2 rounded-2xl bg-ocean-50 p-5 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatINR(state.subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Delivery</dt><dd>{state.delivery_charge === 0 ? "Free" : formatINR(state.delivery_charge)}</dd></div>
        <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-bold text-ocean-700">{formatINR(state.total)}</dd></div>
        <div className="flex justify-between"><dt>Payment</dt><dd>{method}</dd></div>
      </dl>
      {state.payment_method === "upi" && (
        <p className="mt-4 text-sm">We'll confirm your UPI payment shortly. Your stock is held for this order.</p>
      )}
      <div className="mt-6 flex flex-col gap-3">
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-full bg-green-600 px-6 py-3 text-center font-bold text-white">
            Confirm order on WhatsApp
          </a>
        )}
        <Link to="/track" className="text-center font-bold text-ocean-700 hover:underline">Track this order</Link>
      </div>
    </div>
  );
}
