import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchAdminOrders, type AdminOrder } from "../../services/admin";
import { errorMessage } from "../../utils/errors";
import { formatINR } from "../../utils/format";

interface CustomerSummary {
  mobile: string;
  name: string;
  alternateMobile: string | null;
  address: string;
  area: string | null;
  orderCount: number;
  spent: number;
  lastOrderAt: string;
  orders: AdminOrder[];
}

export default function AdminCustomers() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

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

  const customers = useMemo<CustomerSummary[]>(() => {
    const grouped = new Map<string, AdminOrder[]>();
    for (const order of orders) {
      const key = order.mobile;
      grouped.set(key, [...(grouped.get(key) ?? []), order]);
    }

    return Array.from(grouped.entries()).map(([mobile, customerOrders]) => {
      const latest = [...customerOrders].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )[0];
      return {
        mobile,
        name: latest.customer_name,
        alternateMobile: latest.alt_mobile,
        address: latest.address,
        area: latest.area_name,
        orderCount: customerOrders.length,
        spent: customerOrders
          .filter((order) => order.status !== "cancelled")
          .reduce((total, order) => total + Number(order.total), 0),
        lastOrderAt: latest.created_at,
        orders: customerOrders,
      };
    }).sort((a, b) => new Date(b.lastOrderAt).getTime() - new Date(a.lastOrderAt).getTime());
  }, [orders]);

  const query = search.trim().toLowerCase();
  const filtered = customers.filter((customer) =>
    !query ||
    customer.name.toLowerCase().includes(query) ||
    customer.mobile.includes(query) ||
    (customer.alternateMobile ?? "").includes(query),
  );
  const active = customers.find((customer) => customer.mobile === selected);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ocean-900">Customers</h1>
        <input
          aria-label="Search customers"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name or mobile"
          className="w-full max-w-xs rounded-lg border border-line px-3 py-2"
        />
      </div>

      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {loading && <p className="mt-4 text-mute">Loading customers…</p>}
      {!loading && filtered.length === 0 && <p className="mt-4 rounded-xl bg-white p-6 text-center">No customers found.</p>}

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <ul className="space-y-3">
          {filtered.map((customer) => (
            <li key={customer.mobile}>
              <button
                type="button"
                onClick={() => setSelected(customer.mobile)}
                className={`w-full rounded-2xl border p-4 text-left ${
                  selected === customer.mobile
                    ? "border-ocean-700 bg-ocean-50"
                    : "border-line bg-white hover:border-ocean-300"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-ocean-900">{customer.name}</p>
                    <p className="mt-1 text-sm text-mute">{customer.mobile}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatINR(customer.spent)}</p>
                    <p className="text-xs text-mute">{customer.orderCount} {customer.orderCount === 1 ? "order" : "orders"}</p>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>

        {active && (
          <aside className="h-fit rounded-2xl bg-ocean-50 p-4 lg:sticky lg:top-24">
            <h2 className="text-lg font-bold text-ocean-900">{active.name}</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-mute">Mobile</dt><dd className="font-bold">{active.mobile}</dd></div>
              {active.alternateMobile && <div><dt className="text-mute">Alternate mobile</dt><dd>{active.alternateMobile}</dd></div>}
              <div><dt className="text-mute">Address</dt><dd>{active.address}{active.area ? `, ${active.area}` : ""}</dd></div>
              <div><dt className="text-mute">Last order</dt><dd>{new Date(active.lastOrderAt).toLocaleString("en-IN")}</dd></div>
            </dl>

            <h3 className="mt-5 font-bold">Order history</h3>
            <ul className="mt-2 space-y-2">
              {[...active.orders]
                .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                .map((order) => (
                  <li key={order.id} className="rounded-lg bg-white p-3 text-sm">
                    <div className="flex justify-between gap-2">
                      <strong>{order.order_number}</strong>
                      <span>{formatINR(order.total)}</span>
                    </div>
                    <p className="mt-1 text-xs text-mute">
                      {new Date(order.created_at).toLocaleDateString("en-IN")} · {order.status.replaceAll("_", " ")}
                    </p>
                  </li>
                ))}
            </ul>
          </aside>
        )}
      </div>
    </div>
  );
}
