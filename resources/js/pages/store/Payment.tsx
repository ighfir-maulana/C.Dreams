import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { apiMessage } from "@/components/store/Field";
import { ItemRows, StatusBadge, Timeline, TotalsBox } from "@/components/store/OrderParts";
import api from "@/lib/api";
import { rupiah } from "@/store/format";
import { formatDateTime, type OrderData } from "@/store/orders";

function useCountdown(iso: string | null | undefined, active: boolean) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!iso || !active) return;
    const tick = () => setLeft(Math.max(0, new Date(iso).getTime() - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [iso, active]);
  const s = Math.floor(left / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export default function Payment() {
  const { t, i18n } = useTranslation("store");
  const { invoice } = useParams();
  const [order, setOrder] = useState<OrderData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<{ data: OrderData }>(`/payments/${invoice}`);
      setOrder(data.data);
    } catch (e) {
      setError(apiMessage(e, t("common.loadError")));
    }
  }, [invoice, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const pending = order?.status === "pending_payment";
  const countdown = useCountdown(order?.expires_at, pending);

  const act = async (path: string, body?: object) => {
    if (!order) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post<{ data: OrderData }>(`/orders/${order.uuid}/${path}`, body);
      setOrder(data.data);
    } catch (e) {
      setError(apiMessage(e, t("auth.genericError")));
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (!order) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-16 text-center text-sm">
        {error ? (
          <>
            <p className="mb-4 text-cd-accent">{error}</p>
            <Link to="/account/orders" className="underline">
              {t("order.myOrders")}
            </Link>
          </>
        ) : (
          <div className="h-40 animate-pulse bg-cd-bg" />
        )}
      </div>
    );
  }

  const failed = order.status === "cancelled" || order.status === "expired";
  const p = order.payment;
  const heading = pending ? t("payment.title") : failed ? t("payment.failed") : t("payment.success");

  return (
    <>
      <PageMeta title={`${order.invoice} | C.Dreams`} description="Payment" />
      <div className="mx-auto max-w-[900px] px-4 py-8 md:px-8 md:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-black/20 pb-4">
          <h1 className="text-2xl font-bold uppercase">{heading}</h1>
          <StatusBadge status={order.status} />
        </div>

        {error && (
          <p role="alert" className="mb-4 text-xs text-cd-accent">
            {error}
          </p>
        )}

        {pending && <p className="mb-6 text-sm text-cd-gray">{t("payment.notice")}</p>}
        {failed && <p className="mb-6 text-sm text-cd-accent">{p?.failure_reason ?? t("payment.failedText")}</p>}
        {!pending && !failed && <p className="mb-6 text-sm">{t("payment.successText")}</p>}

        <div className="grid gap-8 md:grid-cols-2">
          <section className="space-y-5">
            <dl className="space-y-3 text-sm">
              <Row label={t("payment.invoice")} value={order.invoice} />
              <Row label={t("payment.userName")} value={order.recipient_name} />
              <Row label={t("payment.phone")} value={order.phone} />
              <Row label={t("payment.email")} value={order.email} />
              <Row label={t("checkout.address")} value={order.shipping_address} />
              {order.tracking_number && <Row label={t("order.tracking")} value={order.tracking_number} />}
            </dl>

            {pending && p && (
              <div className="border border-black p-4">
                <p className="text-xs font-semibold uppercase">{t("payment.vaNumber")}</p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <p className="font-mono text-xl font-bold tracking-wider">{p.va_number}</p>
                  <button
                    className="min-h-11 text-xs underline"
                    onClick={() => {
                      void navigator.clipboard?.writeText(p.va_number ?? "");
                      setCopied(true);
                    }}
                  >
                    {copied ? t("order.copied") : t("order.copy")}
                  </button>
                </div>
                <p className="mt-3 text-xs font-semibold uppercase">{t("payment.billAmount")}</p>
                <p className="text-lg font-bold">{rupiah(p.amount)}</p>
                <p className="mt-3 text-xs font-semibold uppercase">{t("payment.limit")}</p>
                <p className="text-sm">{formatDateTime(order.expires_at, i18n.language)}</p>
                <p className="mt-1 font-mono text-lg font-bold text-cd-accent">{countdown}</p>
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-sm font-bold uppercase">{t("payment.detail")}</h2>
            <ItemRows items={order.items} />
            <div className="mt-4">
              <TotalsBox o={order} />
            </div>
          </section>
        </div>

        {pending && p?.simulation_enabled && (
          <div className="mt-8 border border-dashed border-black/40 p-4">
            <p className="mb-1 text-xs font-semibold uppercase">{t("payment.demoTitle")}</p>
            <p className="mb-3 text-xs text-cd-gray">{t("payment.demoText")}</p>
            <div className="flex flex-wrap gap-3">
              <button disabled={busy} className="min-h-11 bg-black px-6 text-xs font-semibold uppercase text-white disabled:opacity-50" onClick={() => act("pay-simulate", { outcome: "paid" })}>
                {t("payment.simulatePaid")}
              </button>
              <button disabled={busy} className="min-h-11 border border-black px-6 text-xs font-semibold uppercase disabled:opacity-50" onClick={() => act("pay-simulate", { outcome: "failed" })}>
                {t("payment.simulateFailed")}
              </button>
            </div>
          </div>
        )}

        {pending && (
          <div className="mt-4">
            <button disabled={busy} className="min-h-11 px-3 text-xs text-cd-accent underline disabled:opacity-50" onClick={() => window.confirm(t("order.confirmCancel")) && act("cancel")}>
                {t("order.cancel")}
              </button>
          </div>
        )}

        <div className="mt-10">
          <h2 className="mb-4 text-sm font-bold uppercase">{t("order.timeline")}</h2>
          <Timeline order={order} />
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/account/orders" className="inline-flex min-h-11 items-center border border-black px-6 text-xs font-semibold uppercase">
            {t("order.myOrders")}
          </Link>
          <Link to="/shop" className="inline-flex min-h-11 items-center bg-black px-6 text-xs font-semibold uppercase text-white">
            {t("common.backToShop")}
          </Link>
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase text-cd-gray">{label}</dt>
      <dd>{value || "-"}</dd>
    </div>
  );
}
