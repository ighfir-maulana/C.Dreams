import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { StatusBadge } from "@/components/store/OrderParts";
import api from "@/lib/api";
import { rupiah } from "@/store/format";
import { formatDateTime, type OrderData } from "@/store/orders";

export default function AccountOrders() {
  const { t, i18n } = useTranslation("store");
  const [orders, setOrders] = useState<OrderData[] | null>(null);

  useEffect(() => {
    api.get<{ data: OrderData[] }>("/orders").then((r) => setOrders(r.data.data));
  }, []);

  if (orders === null) return <div className="h-32 animate-pulse bg-cd-bg" />;
  if (orders.length === 0)
    return (
      <div className="py-12 text-center">
        <p className="mb-4 text-sm text-cd-gray">{t("order.empty")}</p>
        <Link to="/shop" className="inline-flex min-h-11 items-center bg-black px-8 text-xs font-semibold uppercase text-white">
          {t("common.backToShop")}
        </Link>
      </div>
    );

  return (
    <ul className="space-y-3">
      {orders.map((o) => (
        <li key={o.uuid}>
          <Link to={`/payment/${o.invoice}`} className="block border border-black/20 p-4 hover:border-black">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-sm font-bold">{o.invoice}</p>
              <StatusBadge status={o.status} />
            </div>
            <p className="mt-1 text-xs text-cd-gray">
              {formatDateTime(o.created_at, i18n.language)} · {o.items.reduce((n, i) => n + i.quantity, 0)} {t("order.itemsCount")}
            </p>
            <p className="mt-2 text-sm font-bold">{rupiah(o.grand_total)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
