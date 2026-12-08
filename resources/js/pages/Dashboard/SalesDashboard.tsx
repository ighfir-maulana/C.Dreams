import { useEffect, useState } from "react";
import { Link } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { Card, inputClass, StatusPill } from "@/components/admin/ui";
import api from "@/lib/api";
import { rupiah } from "@/store/format";

interface Summary {
  days: number;
  revenue: number;
  profit: number;
  orders: number;
  units_sold: number;
  status_counts: Record<string, number>;
  top_products: { name: string; units: number; revenue: number; profit: number }[];
  daily: { date: string; revenue: number; orders: number }[];
  recent_orders: { invoice: string; uuid: string; customer: string; status: string; grand_total: number }[];
  low_stock: { product: string; size: string | null; color: string | null; stock: number }[];
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-2 text-2xl font-bold text-gray-800 dark:text-white/90">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export default function SalesDashboard() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Summary | null>(null);

  useEffect(() => {
    setData(null);
    api.get("/admin/dashboard/summary", { params: { days } }).then((r) => setData(r.data.data));
  }, [days]);

  const max = Math.max(1, ...(data?.daily.map((d) => d.revenue) ?? [1]));
  const margin = data && data.revenue > 0 ? Math.round((data.profit / data.revenue) * 100) : 0;

  return (
    <>
      <PageMeta title="Dashboard | C.Dreams" description="Sales overview" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">Sales Overview</h1>
        <select aria-label="Period" className={`${inputClass} !h-10 w-40`} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last 12 months</option>
        </select>
      </div>

      {!data ? (
        <div className="h-64 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Revenue" value={rupiah(data.revenue)} hint="Items after discount, excl. shipping" />
            <Stat label="Profit" value={rupiah(data.profit)} hint={`${margin}% margin`} />
            <Stat label="Orders" value={String(data.orders)} hint="Paid orders in period" />
            <Stat label="Units sold" value={String(data.units_sold)} />
          </div>

          <Card title="Daily revenue">
            <div className="flex h-44 items-end gap-[2px]" role="img" aria-label="Daily revenue bar chart">
              {data.daily.map((d) => (
                <div key={d.date} title={`${d.date}: ${rupiah(d.revenue)} (${d.orders} orders)`} className="flex-1 rounded-t bg-brand-500/80 hover:bg-brand-500" style={{ height: `${Math.max((d.revenue / max) * 100, d.revenue ? 3 : 0.5)}%` }} />
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-gray-500">
              <span>{data.daily[0]?.date}</span>
              <span>{data.daily.at(-1)?.date}</span>
            </div>
          </Card>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="Top products (units sold)">
              {data.top_products.length === 0 ? (
                <p className="text-sm text-gray-500">No sales in this period.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-500">
                        <th className="pb-2">Product</th>
                        <th className="pb-2 text-right">Units</th>
                        <th className="pb-2 text-right">Revenue</th>
                        <th className="pb-2 text-right">Profit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.top_products.map((p) => (
                        <tr key={p.name} className="border-t border-gray-100 dark:border-gray-800">
                          <td className="py-2 pr-2">{p.name}</td>
                          <td className="py-2 text-right">{p.units}</td>
                          <td className="py-2 text-right">{rupiah(p.revenue)}</td>
                          <td className="py-2 text-right">{rupiah(p.profit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card title="Orders by status">
              <ul className="space-y-2 text-sm">
                {Object.entries(data.status_counts).map(([s, c]) => (
                  <li key={s} className="flex items-center justify-between">
                    <StatusPill status={s} />
                    <span className="font-semibold">{c}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Recent orders">
              {data.recent_orders.length === 0 ? (
                <p className="text-sm text-gray-500">No orders yet.</p>
              ) : (
                <ul className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
                  {data.recent_orders.map((o) => (
                    <li key={o.uuid} className="flex items-center justify-between gap-3 py-2">
                      <Link to={`/admin/orders/${o.uuid}`} className="font-mono text-xs font-semibold text-brand-500 hover:underline">{o.invoice}</Link>
                      <span className="flex-1 truncate text-gray-500">{o.customer}</span>
                      <StatusPill status={o.status} />
                      <span className="font-semibold">{rupiah(o.grand_total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Low stock (≤ 5)">
              {data.low_stock.length === 0 ? (
                <p className="text-sm text-gray-500">All variants are well stocked.</p>
              ) : (
                <ul className="divide-y divide-gray-100 text-sm dark:divide-gray-800">
                  {data.low_stock.map((v, i) => (
                    <li key={i} className="flex justify-between py-2">
                      <span>{v.product} · {v.size ?? "-"} · {v.color ?? "-"}</span>
                      <span className={v.stock === 0 ? "font-semibold text-error-500" : "font-semibold"}>{v.stock}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
