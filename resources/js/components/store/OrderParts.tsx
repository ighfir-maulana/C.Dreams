import { useTranslation } from "react-i18next";
import { ImagePlaceholder } from "@/components/store/ProductCard";
import { rupiah } from "@/store/format";
import { formatDateTime, type OrderData, type OrderItemData } from "@/store/orders";
import { cn } from "@/utils";

export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation("store");
  const tone =
    status === "paid" || status === "completed" || status === "shipped" || status === "processing"
      ? "bg-black text-white"
      : status === "pending_payment"
        ? "border border-black"
        : "border border-cd-accent text-cd-accent";
  return (
    <span className={cn("inline-block px-2 py-1 text-[11px] font-semibold uppercase", tone)}>{t(`order.status.${status}`)}</span>
  );
}

export function ItemRows({ items }: { items: OrderItemData[] }) {
  const { t } = useTranslation("store");
  return (
    <ul>
      {items.map((i, idx) => (
        <li key={idx} className="flex gap-3 border-b border-black/10 py-3 text-sm">
          <div className="h-20 w-14 shrink-0 overflow-hidden bg-cd-bg">
            {i.image_url ? <img src={i.image_url} alt={i.product_name} className="h-full w-full object-cover" /> : <ImagePlaceholder name={i.product_name} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold">{i.product_name}</p>
            <p className="text-xs text-cd-gray">
              {t("product.size")} : {i.size ?? "-"} · {t("product.colour")} : {i.color ?? "-"}
            </p>
            <p className="text-xs text-cd-gray">
              {i.quantity} × {rupiah(i.unit_price)}
            </p>
          </div>
          <p className="font-bold">{rupiah(i.line_total)}</p>
        </li>
      ))}
    </ul>
  );
}

export function TotalsBox({
  o,
}: {
  o: { subtotal: number; discount_total: number; shipping_cost: number; grand_total: number; voucher_code: string | null };
}) {
  const { t } = useTranslation("store");
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt>{t("cart.subtotal")}</dt>
        <dd>{rupiah(o.subtotal)}</dd>
      </div>
      {o.discount_total > 0 && (
        <div className="flex justify-between">
          <dt>
            {t("cart.discount")} {o.voucher_code && `(${o.voucher_code})`}
          </dt>
          <dd>− {rupiah(o.discount_total)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt>{t("cart.shipping")}</dt>
        <dd>{o.shipping_cost === 0 ? t("order.free") : rupiah(o.shipping_cost)}</dd>
      </div>
      <div className="flex justify-between border-t border-black/10 pt-3 text-base font-bold">
        <dt>{t("cart.total")}</dt>
        <dd>{rupiah(o.grand_total)}</dd>
      </div>
    </dl>
  );
}

export function Timeline({ order }: { order: OrderData }) {
  const { t, i18n } = useTranslation("store");
  return (
    <ol className="space-y-4 border-l border-black/30 pl-5">
      {order.timeline.map((e, idx) => {
        const last = idx === order.timeline.length - 1;
        return (
          <li key={idx} className="relative">
            <span className={cn("absolute -left-[26px] top-1 h-3 w-3 rounded-full border border-black", last ? "bg-black" : "bg-white")} />
            <p className={cn("text-sm", last ? "font-bold" : "text-cd-gray")}>{t(`order.status.${e.status}`)}</p>
            <p className="text-xs text-cd-gray">{formatDateTime(e.at, i18n.language)}</p>
            {e.note && <p className="text-xs">{e.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}
