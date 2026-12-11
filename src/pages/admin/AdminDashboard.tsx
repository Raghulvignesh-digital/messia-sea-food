import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchAdminOrders, type AdminOrder } from "../../services/admin";
import { fetchCatalog } from "../../services/catalog";
import type { Product } from "../../types";
import { errorMessage } from "../../utils/errors";
import { formatINR, formatKg } from "../../utils/format";

const istDate = (value: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));

export default function AdminDashboard() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [orderData, catalogData] = await Promise.all([
        fetchAdminOrders(),
        fetchCatalog(true),
      ]);
      setOrders(orderData);
      setProducts(catalogData.products);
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

  const report = useMemo(() => {
    const today = istDate(new Date().toISOString());
    const todayOrders = orders.filter((order) => istDate(order.created_at) === today);
    const activeOrders = orders.filter((order) => order.status !== "cancelled");
    const revenue = activeOrders
      .filter((order) => order.status === "delivered" || order.payment_status === "paid")
      .reduce((sum, order) => sum + Number(order.total), 0);
    const pendingOrders = orders.filter((order) =>
      ["pending", "confirmed", "preparing", "ready_for_dispatch", "out_for_delivery"].includes(order.status),
    ).length;
    const pendingUpi = orders.filter((order) => order.payment_status === "pending_verification").length;
    const delivered = orders.filter((order) => order.status === "delivered").length;
    const cancelled = orders.filter((order) => order.status === "cancelled").length;
    const lowStock = products.filter((product) => product.isActive && product.stockKg <= product.lowStockKg);

    const daily = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const key = istDate(date.toISOString());
      const dayOrders = orders.filter((order) =>
        istDate(order.created_at) === key && order.status !== "cancelled",
      );
      return {
        key,
        label: new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }).format(date),
        orders: dayOrders.length,
        revenue: dayOrders.reduce((sum, order) => sum + Number(order.total), 0),
      };
    });

    return {
      today: todayOrders,
      revenue,
      pendingOrders,
      pendingUpi,
      delivered,
      cancelled,
      lowStock,
      daily,
    };
  }, [orders, products]);

  const maxOrders = Math.max(1, ...report.daily.map((day) => day.orders));

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ocean-900">Dashboard</h1>
        <button type="button" onClick={() => void load()} className="rounded-full border border-line px-4 py-2 text-sm font-bold">Refresh</button>
      </div>

      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {loading && <p className="mt-4 text-mute">Loading dashboard…</p>}

      {!loading && (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Today's orders" value={String(report.today.length)} />
            <Metric label="Confirmed revenue" value={formatINR(report.revenue)} />
            <Metric label="Pending orders" value={String(report.pendingOrders)} accent />
            <Metric label="UPI to verify" value={String(report.pendingUpi)} accent />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
            <section className="rounded-2xl border border-line bg-white p-4">
              <h2 className="font-bold text-ocean-900">Last 7 days</h2>
              <div className="mt-5 flex h-52 items-end gap-3">
                {report.daily.map((day) => (
                  <div key={day.key} className="flex h-full flex-1 flex-col justify-end text-center">
                    <span className="mb-1 text-xs font-bold">{day.orders}</span>
                    <div
                      className="mx-auto w-full max-w-12 rounded-t-lg bg-ocean-600"
                      style={{ height: `${Math.max(day.orders ? 12 : 2, (day.orders / maxOrders) * 80)}%` }}
                      title={`${formatINR(day.revenue)} revenue`}
                    />
                    <span className="mt-2 text-xs text-mute">{day.label}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-white p-4">
              <h2 className="font-bold text-ocean-900">Order summary</h2>
              <dl className="mt-3 space-y-3 text-sm">
                <MetricRow label="Delivered" value={String(report.delivered)} />
                <MetricRow label="Cancelled" value={String(report.cancelled)} />
                <MetricRow label="All-time orders" value={String(orders.length)} />
              </dl>
              <Link to="/admin/orders" className="mt-5 block rounded-full bg-ocean-700 px-4 py-2.5 text-center text-sm font-bold text-white">
                Manage orders
              </Link>
            </section>
          </div>

          <section className="mt-4 rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-ocean-900">Low stock</h2>
              <Link to="/admin/products" className="text-sm font-bold text-ocean-700 hover:underline">View products</Link>
            </div>
            {report.lowStock.length === 0 ? (
              <p className="mt-3 text-sm text-mute">No active products are low in stock.</p>
            ) : (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {report.lowStock.map((product) => (
                  <li key={product.id} className="rounded-xl bg-amber-50 p-3">
                    <p className="font-bold">{product.name}</p>
                    <p className="text-sm text-amber-800">
                      {formatKg(product.stockKg)} · threshold {formatKg(product.lowStockKg)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Metric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${accent ? "border-amber-200 bg-amber-50" : "border-line bg-white"}`}>
      <p className="text-sm text-mute">{label}</p>
      <p className="mt-1 text-2xl font-bold text-ocean-900">{value}</p>
    </div>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-line pb-2">
      <dt className="text-mute">{label}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  );
}
