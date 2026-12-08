import { useTranslation } from "react-i18next";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { apiError, Card, ghostBtn, inputClass, labelClass, primaryBtn, StatusPill } from "@/components/admin/ui";
import api from "@/lib/api";
import { rupiah } from "@/store/format";
import type { OrderData } from "@/store/orders";

type AdminOrder = OrderData & { next_statuses: string[]; customer_name: string | null };

export default function OrderDetail() {
  const { t } = useTranslation("admin");
  const { uuid } = useParams<{ uuid: string }>();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [tracking, setTracking] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api.get(`/admin/orders/${uuid}`).then((r) => setOrder(r.data.data)).catch((e) => setError(apiError(e, t("common.error"))));
  }, [uuid]);

  useEffect(load, [load]);

  const move = async (status: string) => {
    if (status === "cancelled" && !confirm(t("orders.confirmCancel"))) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post(`/admin/orders/${uuid}/transition`, { status, tracking_number: tracking || undefined, note: note || undefined });
      setOrder(data.data);
      setNote("");
    } catch (e) {
      setError(apiError(e, t("common.error")));
    } finally {
      setBusy(false);
    }
  };

  if (!order) return error ? <p className="text-error-500">{error}</p> : <div className="h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />;

  const dt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "-");

  return (
    <>
      <PageMeta title={`${order.invoice} | Dashboard`} description={t("orders.detail")} />
      <PageBreadCrumb pageTitle={`${t("orders.order")} ${order.invoice}`} />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card title={t("orders.items")}>
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {order.items.map((i, n) => (
                <li key={n} className="flex items-center gap-3 py-3 text-sm">
                  <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-white/5">
                    {i.image_url && <img src={i.image_url} alt="" className="size-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-800 dark:text-white/90">{i.product_name}</p>
                    <p className="text-xs text-gray-500">
                      {t("orders.size")} {i.size ?? "-"} · {i.color ?? "-"} · {i.quantity} × {rupiah(i.unit_price)}
                    </p>
                  </div>
                  <p className="font-semibold">{rupiah(i.line_total)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-gray-100 pt-4 text-sm dark:border-gray-800">
              <div className="flex justify-between"><dt>{t("orders.subtotal")}</dt><dd>{rupiah(order.subtotal)}</dd></div>
              {order.discount_total > 0 && <div className="flex justify-between"><dt>{t("orders.discount")} {order.voucher_code && `(${order.voucher_code})`}</dt><dd>− {rupiah(order.discount_total)}</dd></div>}
              <div className="flex justify-between"><dt>{t("orders.shipping")}</dt><dd>{rupiah(order.shipping_cost)}</dd></div>
              <div className="flex justify-between text-base font-semibold"><dt>{t("orders.total")}</dt><dd>{rupiah(order.grand_total)}</dd></div>
            </dl>
          </Card>

          <Card title={t("orders.timeline")}>
            <ol className="space-y-3 text-sm">
              {order.timeline.map((e, i) => (
                <li key={i} className="flex flex-wrap items-center gap-x-3">
                  <StatusPill status={e.status} />
                  <span className="text-gray-500">{dt(e.at)}</span>
                  {e.note && <span>{e.note}</span>}
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title={t("orders.customer")}>
            <dl className="space-y-2 text-sm">
              <div><dt className="text-xs text-gray-500">{t("common.name")}</dt><dd>{order.recipient_name}</dd></div>
              <div><dt className="text-xs text-gray-500">{t("orders.account")}</dt><dd>{order.customer_name} · {order.email}</dd></div>
              <div><dt className="text-xs text-gray-500">{t("orders.phone")}</dt><dd>{order.phone}</dd></div>
              <div><dt className="text-xs text-gray-500">{t("orders.address")}</dt><dd>{order.shipping_address}</dd></div>
              <div><dt className="text-xs text-gray-500">{t("orders.payment")}</dt><dd>{order.payment?.status} · VA {order.payment?.va_number}</dd></div>
              <div><dt className="text-xs text-gray-500">{t("orders.paidAt")}</dt><dd>{dt(order.paid_at)}</dd></div>
              {order.tracking_number && <div><dt className="text-xs text-gray-500">{t("orders.tracking")}</dt><dd className="font-mono">{order.tracking_number}</dd></div>}
            </dl>
          </Card>

          <Card title={t("common.status")}>
            <div className="mb-4"><StatusPill status={order.status} /></div>
            {order.next_statuses.length === 0 ? (
              <p className="text-sm text-gray-500">{order.status === "pending_payment" ? t("orders.waiting") : t("orders.noActions")}</p>
            ) : (
              <div className="space-y-3">
                {order.next_statuses.includes("shipped") && (
                  <div>
                    <label className={labelClass}>{t("orders.tracking")}</label>
                    <input className={inputClass} value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder={t("orders.trackingExample")} />
                  </div>
                )}
                <div>
                  <label className={labelClass}>{t("orders.note")}</label>
                  <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {order.next_statuses.map((s) => (
                    <button key={s} disabled={busy} onClick={() => move(s)} className={s === "cancelled" ? `${ghostBtn} !text-error-600` : primaryBtn}>
                      {t(`orders.action.${s}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {error && <p role="alert" className="mt-3 text-sm text-error-500">{error}</p>}
          </Card>

          <Link to="/admin/orders" className={ghostBtn}>{t("orders.back")}</Link>
        </div>
      </div>
    </>
  );
}
