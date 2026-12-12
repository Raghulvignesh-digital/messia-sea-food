import { useCallback, useEffect, useState } from "react";
import {
  cancelAdminOrder,
  fetchAdminOrders,
  updateAdminOrder,
  updateAdminPayment,
  type AdminOrder,
} from "../../services/admin";
import { errorMessage } from "../../utils/errors";
import { formatINR, whatsappLinkForNumber } from "../../utils/format";

const statuses: Array<AdminOrder["status"]> = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_dispatch",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const statusLabels: Record<AdminOrder["status"], string> = {
  pending: "Received",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready_for_dispatch: "Ready for dispatch",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const paymentLabels: Record<AdminOrder["payment_status"], string> = {
  unpaid: "Cash / unpaid",
  pending_verification: "Verify UPI",
  paid: "Paid",
  failed: "Failed",
};

export default function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setOrders(await fetchAdminOrders());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const update = async (order: AdminOrder, patch: Partial<Pick<AdminOrder, "status" | "payment_status" | "admin_notes">>) => {
    setBusy(order.id);
    setError(null);
    try {
      await updateAdminOrder(
        order.id,
        patch.status ?? order.status,
        patch.payment_status ?? order.payment_status,
        patch.admin_notes ?? order.admin_notes ?? "",
      );
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const pay = async (order: AdminOrder, status: "pending_verification" | "verified" | "rejected") => {
    setBusy(order.id);
    setError(null);
    try {
      await updateAdminPayment(order.id, status);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const cancel = async (order: AdminOrder) => {
    if (!window.confirm(`Cancel order ${order.order_number}? Its held stock will be restored.`)) return;
    setBusy(order.id);
    setError(null);
    try {
      await cancelAdminOrder(order.id);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ocean-900">Orders</h1>
        <button type="button" onClick={() => void load()} className="rounded-full border border-line px-4 py-2 text-sm font-bold">Refresh</button>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {loading && <p className="mt-4 text-mute">Loading orders…</p>}
      {!loading && orders.length === 0 && <p className="mt-4 rounded-xl bg-white p-6 text-center">No orders yet.</p>}

      <ul className="mt-4 space-y-4">
        {orders.map((order) => {
          const payment = order.payments[0];
          return (
            <li key={order.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-ocean-900">{order.order_number}</p>
                  <p className="text-sm text-mute">{new Date(order.created_at).toLocaleString("en-IN")}</p>
                </div>
                <div className="flex items-center gap-3">
                  {(() => {
                    const message =
                      `Hi ${order.customer_name}, regarding your Messia Sea Food order ${order.order_number}: ` +
                      `status ${statusLabels[order.status]}, total ${formatINR(order.total)}.`;
                    const link = whatsappLinkForNumber(order.mobile, message);
                    return link ? (
                      <a href={link} target="_blank" rel="noopener noreferrer" className="rounded-full bg-fresh-600 px-4 py-2 text-sm font-bold text-white">
                        WhatsApp
                      </a>
                    ) : null;
                  })()}
                  <p className="text-lg font-bold text-ocean-700">{formatINR(order.total)}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_280px]">
                <div className="text-sm">
                  <p><strong>{order.customer_name}</strong> · {order.mobile}{order.alt_mobile ? ` / ${order.alt_mobile}` : ""}</p>
                  <p className="mt-1">{order.address}{order.area_name ? `, ${order.area_name}` : ""}</p>
                  {order.landmark && <p className="text-mute">Landmark: {order.landmark}</p>}
                  {order.instructions && <p className="text-mute">Instructions: {order.instructions}</p>}
                  {order.latitude != null && order.longitude != null && (
                    <div className="mt-3 rounded-lg border border-ocean-100 bg-ocean-50 p-3">
                      <p className="font-bold text-ocean-900">Customer GPS location</p>
                      <p className="mt-1 text-xs text-mute">
                        {order.latitude.toFixed(6)}, {order.longitude.toFixed(6)}
                        {order.location_accuracy_m != null
                          ? ` · accuracy ${Math.round(order.location_accuracy_m)} m`
                          : ""}
                      </p>
                      <a
                        href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block rounded-full bg-ocean-700 px-4 py-2 text-sm font-bold text-white"
                      >
                        Open in Google Maps
                      </a>
                    </div>
                  )}
                  <ul className="mt-3 space-y-1 border-t border-line pt-3">
                    {order.order_items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-3">
                        <span>{item.product_name} · {item.qty_kg} kg · {item.cleaning}</span>
                        <span className="font-bold">{formatINR(item.line_total)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3 rounded-xl bg-ocean-50 p-3">
                  <label className="block text-sm font-bold">Order status
                    <select
                      className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
                      value={order.status}
                      disabled={busy === order.id}
                      onChange={(e) => void update(order, { status: e.target.value as AdminOrder["status"] })}
                    >
                      {statuses.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
                    </select>
                  </label>

                  <label className="block text-sm font-bold">Payment
                    <select
                      className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
                      value={order.payment_status}
                      disabled={busy === order.id}
                      onChange={(e) => void update(order, { payment_status: e.target.value as AdminOrder["payment_status"] })}
                    >
                      {Object.entries(paymentLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>

                  {order.payment_method === "upi" && payment && (
                    <div className="text-xs">
                      <p>UTR: <strong>{payment.upi_reference || "-"}</strong></p>
                      <div className="mt-2 flex gap-2">
                        <button type="button" disabled={busy === order.id} onClick={() => void pay(order, "verified")} className="rounded-full bg-fresh-600 px-3 py-1.5 font-bold text-white">Verify</button>
                        <button type="button" disabled={busy === order.id} onClick={() => void pay(order, "rejected")} className="rounded-full border border-red-300 px-3 py-1.5 font-bold text-red-700">Reject</button>
                      </div>
                    </div>
                  )}

                  <label className="block text-sm font-bold">Admin notes
                    <textarea
                      key={`${order.id}-${order.admin_notes ?? ""}`}
                      defaultValue={order.admin_notes ?? ""}
                      className="mt-1 min-h-20 w-full rounded-lg border border-line bg-white px-3 py-2"
                      onBlur={(event) => {
                        if (event.target.value !== (order.admin_notes ?? "")) {
                          void update(order, { admin_notes: event.target.value });
                        }
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    disabled={busy === order.id || order.status === "cancelled"}
                    onClick={() => void cancel(order)}
                    className="w-full rounded-full border border-red-300 px-3 py-2 text-sm font-bold text-red-700 disabled:opacity-40"
                  >
                    Cancel order
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
