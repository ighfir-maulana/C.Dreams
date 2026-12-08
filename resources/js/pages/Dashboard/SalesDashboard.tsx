import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { Card, downloadCsv, ghostBtn, inputClass, StatusPill } from "@/components/admin/ui";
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
  average_order: number;
  new_customers: number;
  by_category: { name: string; units: number; revenue: number }[];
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
  const { t } = useTranslation("admin");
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
      <PageMeta title={`${t("nav.dashboard")} | C.Dreams`} description={t("dashboard.title")} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">{t("dashboard.title")}</h1>
        <div className="flex flex-wrap gap-2">
        <button type="button" className={ghostBtn} onClick={() => void downloadCsv("/admin/dashboard/export", `laporan-penjualan-${days}-hari.csv`, { days })}>{t("common.exportCsv")}</button>
        <select aria-label={t("dashboard.period")} className={`${inputClass} !h-10 w-40`} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>{t("dashboard.days7")}</option>
          <option value={30}>{t("dashboard.days30")}</option>
          <option value={90}>{t("dashboard.days90")}</option>
          <option value={365}>{t("dashboard.months12")}</option>
        </select>
        </div>
      </div>

      {!data ? (
        <div className="h-64 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Stat label={t("dashboard.revenue")} value={rupiah(data.revenue)} hint={t("dashboard.revenueHint")} />
            <Stat label={t("dashboard.profit")} value={rupiah(data.profit)} hint={t("dashboard.margin", { value: margin })} />
            <Stat label={t("orders.title")} value={String(data.orders)} hint={t("dashboard.ordersHint")} />
            <Stat label={t("dashboard.unitsSold")} value={String(data.units_sold)} />
            <Stat label={t("dashboard.aov")} value={rupiah(data.average_order)} />
            <Stat label={t("dashboard.newCustomers")} value={String(data.new_customers)} />
          </div>

          <Card title={t("dashboard.daily")}>
            <div className="flex h-44 items-end gap-[2px]" role="img" aria-label={t("dashboard.daily")}>
              {data.daily.map((d) => (
                <div key={d.date} title={`${d.date}: ${rupiah(d.revenue)} (${d.orders})`} className="flex-1 rounded-t bg-brand-500/80 hover:bg-brand-500" style={{ height: `${Math.max((d.revenue / max) * 100, d.revenue ? 3 : 0.5)}%` }} />
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-gray-500">
              <span>{data.daily[0]?.date}</span>
              <span>{data.daily.at(-1)?.date}</span>
            </div>
          </Card>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title={t("dashboard.top")}>
              {data.top_products.length === 0 ? (
                <p className="text-sm text-gray-500">{t("dashboard.noSales")}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-500">
                        <th className="pb-2">{t("dashboard.product")}</th>
                        <th className="pb-2 text-right">{t("dashboard.units")}</th>
                        <th className="pb-2 text-right">{t("dashboard.revenue")}</th>
                        <th className="pb-2 text-right">{t("dashboard.profit")}</th>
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

            <Card title={t("dashboard.byCategory")}>
              {data.by_category.length === 0 ? (
                <p className="text-sm text-gray-500">{t("dashboard.noSales")}</p>
              ) : (
                <ul className="space-y-3 text-sm">
                  {data.by_category.map((c) => (
                    <li key={c.name}>
                      <div className="mb-1 flex justify-between"><span>{c.name} · {c.units}</span><span className="font-semibold">{rupiah(c.revenue)}</span></div>
                      <div className="h-2 rounded bg-gray-100 dark:bg-white/10"><div className="h-2 rounded bg-brand-500" style={{ width: `${Math.max((c.revenue / Math.max(1, data.by_category[0].revenue)) * 100, 2)}%` }} /></div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title={t("dashboard.byStatus")}>
              <ul className="space-y-2 text-sm">
                {Object.entries(data.status_counts).map(([s, c]) => (
                  <li key={s} className="flex items-center justify-between">
                    <StatusPill status={s} />
                    <span className="font-semibold">{c}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title={t("dashboard.recent")}>
              {data.recent_orders.length === 0 ? (
                <p className="text-sm text-gray-500">{t("dashboard.noOrders")}</p>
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

            <Card title={t("dashboard.lowStock")}>
              {data.low_stock.length === 0 ? (
                <p className="text-sm text-gray-500">{t("dashboard.stockOk")}</p>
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
