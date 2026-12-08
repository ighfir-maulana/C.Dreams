import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { apiMessage, inputClass, PrimaryButton } from "@/components/store/Field";
import { ItemRows, StatusBadge, Timeline, TotalsBox } from "@/components/store/OrderParts";
import api from "@/lib/api";
import type { OrderData } from "@/store/orders";

export default function TrackOrder() {
  const { t } = useTranslation("store");
  const [params, setParams] = useSearchParams();
  const [invoice, setInvoice] = useState(params.get("invoice") ?? "");
  const [order, setOrder] = useState<OrderData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOrder(null);
    try {
      const { data } = await api.get<{ data: OrderData }>("/track-order", { params: { invoice: invoice.trim() } });
      setOrder(data.data);
      setParams({ invoice: invoice.trim() });
    } catch (err) {
      setError(apiMessage(err, t("auth.genericError")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageMeta title="Track Orders | C.Dreams" description="Track your order" />
      <div className="mx-auto max-w-[760px] px-4 py-8 md:px-8 md:py-12">
        <h1 className="mb-2 text-2xl font-bold uppercase">{t("track.title")}</h1>
        <p className="mb-6 text-sm text-cd-gray">{t("track.text")}</p>
        <form onSubmit={search} className="mb-8 flex flex-col gap-3 sm:flex-row">
          <input className={inputClass} value={invoice} onChange={(e) => setInvoice(e.target.value)} placeholder="INV-261208-00001" required aria-label={t("payment.invoice")} />
          <PrimaryButton disabled={busy}>{t("track.search")}</PrimaryButton>
        </form>
        {error && (
          <p role="alert" className="text-sm text-cd-accent">
            {error}
          </p>
        )}
        {order && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/20 pb-3">
              <p className="font-mono font-bold">{order.invoice}</p>
              <StatusBadge status={order.status} />
            </div>
            {order.tracking_number && (
              <p className="text-sm">
                <span className="font-semibold uppercase">{t("order.tracking")}:</span> {order.tracking_number}
              </p>
            )}
            <Timeline order={order} />
            <div>
              <ItemRows items={order.items} />
              <div className="mt-4">
                <TotalsBox o={order} />
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
