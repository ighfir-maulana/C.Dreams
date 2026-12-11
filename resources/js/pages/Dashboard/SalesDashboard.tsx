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

  const margin = data && data.revenue > 0 ? Math.round((data.profit / data.revenue) * 100) : 0;

  return (
    <>
      <PageMeta title={`${t("nav.dashboard")} | C.Dreams`} description={t("dashboard.title")} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">{t("dashboard.title")}</h1>
        <div className="flex items-center gap-2">
        <button type="button" className={`${ghostBtn} shrink-0 whitespace-nowrap`} onClick={() => void downloadCsv("/admin/dashboard/export", `laporan-penjualan-${days}-hari.csv`, { days })}>{t("common.exportCsv")}</button>
        <select aria-label={t("dashboard.period")} className={`${inputClass} !h-10 !w-auto min-w-0 pr-9`} value={days} onChange={(e) => setDays(Number(e.target.value))}>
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
            <DailyChart daily={data.daily} />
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
                          <td className="whitespace-nowrap py-2 pl-3 text-right">{rupiah(p.revenue)}</td>
                          <td className="whitespace-nowrap py-2 pl-3 text-right">{rupiah(p.profit)}</td>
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
                <CategoryBars rows={data.by_category} total={data.revenue} />
              )}
            </Card>

            <Card title={t("dashboard.byStatus")}>
              <StatusChart counts={data.status_counts} />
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

/* ---------- Grafik (warna dari palet tervalidasi: biru = pendapatan, kategori = urutan tetap) ---------- */

const BLUE = "#257de0";
const BLUE_DARK = "#1757ac";
/** Warna kategori mengikuti nama (urut abjad), bukan peringkat, agar tidak berubah saat urutan berganti. */
const CATEGORY_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];

const compact = (n: number) =>
  n >= 1_000_000 ? `Rp ${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(".", ",")} jt` : n >= 1000 ? `Rp ${Math.round(n / 1000)} rb` : `Rp ${n}`;

function DailyChart({ daily }: { daily: Summary["daily"] }) {
  const { t } = useTranslation("admin");
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((d) => d.revenue));
  const avg = daily.reduce((s, d) => s + d.revenue, 0) / Math.max(1, daily.length);
  const best = daily.reduce((bi, d, i) => (d.revenue > daily[bi].revenue ? i : bi), 0);
  const h = (v: number) => `${(v / max) * 100}%`;
  const active = hover ?? null;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-600">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: BLUE }} />{t("dashboard.revenue")}</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: BLUE_DARK }} />{t("dashboard.bestDay")}</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-gray-500" />{t("dashboard.avgLine", { value: compact(Math.round(avg)) })}</span>
      </div>
      <div className="flex gap-2">
        <div className="flex h-52 flex-col justify-between py-0 text-right text-[11px] text-gray-500">
          <span>{compact(max)}</span>
          <span>{compact(Math.round(max / 2))}</span>
          <span>0</span>
        </div>
        <div className="relative h-52 flex-1" onMouseLeave={() => setHover(null)}>
          {/* grid */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            <div className="border-t border-gray-100" /><div className="border-t border-gray-100" /><div className="border-t border-gray-200" />
          </div>
          {/* rata-rata */}
          {avg > 0 && <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-gray-500/70" style={{ bottom: h(avg) }} />}
          <div className="absolute inset-0 flex items-end gap-[2px]" role="img" aria-label={t("dashboard.daily")}>
            {daily.map((d, i) => (
              <div key={d.date} className="flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)}>
                <div
                  className="w-full rounded-t-[4px] transition-opacity"
                  style={{
                    height: d.revenue ? `max(${h(d.revenue)}, 3px)` : "1px",
                    background: d.revenue ? (i === best ? BLUE_DARK : BLUE) : "#e5e7eb",
                    opacity: active === null || active === i ? 1 : 0.45,
                  }}
                />
              </div>
            ))}
          </div>
          {active !== null && (
            <div
              className="pointer-events-none absolute z-20 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-3 py-2 text-xs text-white shadow-lg"
              style={{ left: `${((active + 0.5) / daily.length) * 100}%`, bottom: `calc(${h(daily[active].revenue)} + 8px)` }}
            >
              <p className="font-semibold">{rupiah(daily[active].revenue)}</p>
              <p className="text-white/70">{daily[active].date} · {t("dashboard.ordersN", { count: daily[active].orders })}</p>
            </div>
          )}
        </div>
      </div>
      <div className="mt-2 flex justify-between pl-14 text-xs text-gray-500">
        <span>{daily[0]?.date}</span>
        <span>{daily.at(-1)?.date}</span>
      </div>
    </div>
  );
}

function CategoryBars({ rows, total }: { rows: Summary["by_category"]; total: number }) {
  const { t } = useTranslation("admin");
  const names = [...rows.map((r) => r.name)].sort();
  const top = Math.max(1, ...rows.map((r) => r.revenue));
  return (
    <ul className="space-y-4 text-sm">
      {rows.map((c) => {
        const color = CATEGORY_COLORS[names.indexOf(c.name) % CATEGORY_COLORS.length];
        const share = total > 0 ? Math.round((c.revenue / total) * 100) : 0;
        return (
          <li key={c.name}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="inline-flex items-center gap-2 font-medium text-gray-800">
                <span className="size-2.5 rounded-sm" style={{ background: color }} />
                {c.name}
                <span className="font-normal text-gray-500">· {c.units} {t("dashboard.units").toLowerCase()}</span>
              </span>
              <span className="text-right">
                <span className="font-semibold text-gray-800">{rupiah(c.revenue)}</span>
                <span className="ml-2 text-xs text-gray-500">{t("dashboard.share", { value: share })}</span>
              </span>
            </div>
            <div className="h-3 rounded bg-gray-100">
              <div className="h-3 rounded" style={{ width: `${Math.max((c.revenue / top) * 100, 2)}%`, background: color }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Status dikelompokkan menurut arti: kuning = menunggu, biru = berjalan, hijau = selesai, abu = kedaluwarsa, merah = batal. */
const STATUS_GROUPS = [
  { key: "statusWaiting", color: "#fbb315", statuses: ["pending_payment"] },
  { key: "statusProgress", color: "#257de0", statuses: ["paid", "processing", "shipped"] },
  { key: "statusDone", color: "#0aac23", statuses: ["completed"] },
  { key: "statusExpired", color: "#9c9c9c", statuses: ["expired"] },
  { key: "statusCancelled", color: "#dc3c3d", statuses: ["cancelled"] },
];

function StatusChart({ counts }: { counts: Record<string, number> }) {
  const { t } = useTranslation("admin");
  const groups = STATUS_GROUPS.map((g) => ({ ...g, count: g.statuses.reduce((s, k) => s + (counts[k] ?? 0), 0) }));
  const total = groups.reduce((s, g) => s + g.count, 0);
  if (total === 0) return <p className="text-sm text-gray-500">{t("dashboard.noOrders")}</p>;

  return (
    <div>
      <div className="flex h-4 gap-[2px] overflow-hidden rounded" role="img" aria-label={t("dashboard.byStatus")}>
        {groups.filter((g) => g.count > 0).map((g) => (
          <div key={g.key} title={`${t(`dashboard.${g.key}`)}: ${g.count}`} style={{ flexGrow: g.count, background: g.color }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {groups.map((g) => (
          <li key={g.key}>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-gray-800">
                <span className="size-2.5 rounded-sm" style={{ background: g.color }} />
                {t(`dashboard.${g.key}`)}
              </span>
              <span>
                <span className="font-semibold text-gray-800">{g.count}</span>
                <span className="ml-2 inline-block w-10 text-right text-xs text-gray-500">{Math.round((g.count / total) * 100)}%</span>
              </span>
            </div>
            {g.statuses.length > 1 && (
              <div className="mt-1 flex flex-wrap gap-1.5 pl-[18px]">
                {g.statuses.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1 text-xs text-gray-500">
                    <StatusPill status={s} /> {counts[s] ?? 0}
                  </span>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
