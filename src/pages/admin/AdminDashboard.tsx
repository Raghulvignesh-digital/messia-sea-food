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

const toDateKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

type Period = "today" | "7days" | "month" | "year" | "custom";

export default function AdminDashboard() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("7days");
  const [selectedYear, setSelectedYear] = useState(String(new Date().getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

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
    const today = toDateKey(new Date());
    let start = today;
    let end = today;

    if (period === "7days") {
      const date = new Date();
      date.setDate(date.getDate() - 6);
      start = toDateKey(date);
    } else if (period === "month") {
      start = `${today.slice(0, 7)}-01`;
      end = today;
    } else if (period === "year") {
      start = `${selectedYear}-01-01`;
      end = `${selectedYear}-12-31`;
    } else if (period === "custom") {
      start = fromDate || today;
      end = toDate || fromDate || today;
    }

    if (selectedMonth && period === "month") {
      start = `${selectedMonth}-01`;
      const [year, month] = selectedMonth.split("-").map(Number);
      const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      end = `${selectedMonth}-${String(lastDay).padStart(2, "0")}`;
    }

    if (start > end) [start, end] = [end, start];

    const rangeOrders = orders.filter((order) => {
      const key = istDate(order.created_at);
      return key >= start && key <= end;
    });
    const revenue = rangeOrders
      .filter((order) => order.status !== "cancelled")
      .filter((order) => order.status === "delivered" || order.payment_status === "paid")
      .reduce((sum, order) => sum + Number(order.total), 0);
    const pendingOrders = rangeOrders.filter((order) =>
      ["pending", "confirmed", "preparing", "ready_for_dispatch", "out_for_delivery"].includes(order.status),
    ).length;
    const pendingUpi = rangeOrders.filter((order) => order.payment_status === "pending_verification").length;
    const delivered = rangeOrders.filter((order) => order.status === "delivered").length;
    const cancelled = rangeOrders.filter((order) => order.status === "cancelled").length;
    const lowStock = products.filter((product) => product.isActive && product.stockKg <= product.lowStockKg);

    const chart = [];
    if (period === "year") {
      for (let month = 1; month <= 12; month++) {
        const prefix = `${selectedYear}-${String(month).padStart(2, "0")}`;
        const monthOrders = rangeOrders.filter((order) => istDate(order.created_at).startsWith(prefix));
        chart.push({
          key: prefix,
          label: new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "Asia/Kolkata" }).format(
            new Date(Date.UTC(Number(selectedYear), month - 1, 1)),
          ),
          orders: monthOrders.length,
          revenue: monthOrders.reduce((sum, order) => sum + Number(order.total), 0),
        });
      }
    } else {
      const startDate = new Date(`${start}T12:00:00Z`);
      const endDate = new Date(`${end}T12:00:00Z`);
      const days = Math.min(62, Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1));
      for (let index = 0; index < days; index++) {
        const date = new Date(startDate);
        date.setUTCDate(startDate.getUTCDate() + index);
        const key = toDateKey(date);
        const dayOrders = rangeOrders.filter((order) => istDate(order.created_at) === key);
        chart.push({
          key,
          label: new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" }).format(date),
          orders: dayOrders.length,
          revenue: dayOrders.reduce((sum, order) => sum + Number(order.total), 0),
        });
      }
    }

    return {
      rangeOrders,
      start,
      end,
      revenue,
      pendingOrders,
      pendingUpi,
      delivered,
      cancelled,
      lowStock,
      chart,
    };
  }, [orders, products, period, selectedYear, selectedMonth, fromDate, toDate]);

  const maxOrders = Math.max(1, ...report.chart.map((day) => day.orders));
  const availableYears = Array.from(new Set([
    ...orders.map((order) => istDate(order.created_at).slice(0, 4)),
    String(new Date().getFullYear()),
  ])).sort((a, b) => b.localeCompare(a));

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ocean-900">Dashboard</h1>
        <button type="button" onClick={() => void load()} className="rounded-full border border-line px-4 py-2 text-sm font-bold">Refresh</button>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white p-3">
        <label className="text-sm font-bold">
          Period
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value as Period)}
            className="mt-1 block rounded-lg border border-line px-3 py-2"
          >
            <option value="today">Today</option>
            <option value="7days">Last 7 days</option>
            <option value="month">Month</option>
            <option value="year">Year</option>
            <option value="custom">Custom date range</option>
          </select>
        </label>
        {period === "month" && (
          <label className="text-sm font-bold">
            Month
            <input
              type="month"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className="mt-1 block rounded-lg border border-line px-3 py-2"
            />
          </label>
        )}
        {period === "year" && (
          <label className="text-sm font-bold">
            Year
            <select
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
              className="mt-1 block rounded-lg border border-line px-3 py-2"
            >
              {availableYears.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </label>
        )}
        {period === "custom" && (
          <>
            <label className="text-sm font-bold">
              From
              <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="mt-1 block rounded-lg border border-line px-3 py-2" />
            </label>
            <label className="text-sm font-bold">
              To
              <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="mt-1 block rounded-lg border border-line px-3 py-2" />
            </label>
          </>
        )}
        <p className="pb-2 text-xs text-mute">
          {report.start} to {report.end}
        </p>
      </div>

      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {loading && <p className="mt-4 text-mute">Loading dashboard…</p>}

      {!loading && (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Orders in range" value={String(report.rangeOrders.length)} />
            <Metric label="Confirmed revenue" value={formatINR(report.revenue)} />
            <Metric label="Pending orders" value={String(report.pendingOrders)} accent />
            <Metric label="UPI to verify" value={String(report.pendingUpi)} accent />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
            <section className="rounded-2xl border border-line bg-white p-4">
              <h2 className="font-bold text-ocean-900">Orders chart</h2>
              <div className="mt-5 flex h-52 items-end gap-3">
                {report.chart.map((day) => (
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
