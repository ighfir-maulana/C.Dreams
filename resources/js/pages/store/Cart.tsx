import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import { ImagePlaceholder } from "@/components/store/ProductCard";
import { apiMessage } from "@/components/store/Field";
import { rupiah } from "@/store/format";
import { useCart, type CartItem } from "@/store/cart";
import { cn } from "@/utils";

export default function Cart() {
  const { t } = useTranslation("store");
  const { items, summary, loading, update, remove, clear, moveToWishlist } = useCart();
  const [error, setError] = useState("");

  const run = async (fn: () => Promise<void>) => {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(apiMessage(e, t("auth.genericError")));
    }
  };

  const line = (i: CartItem) => (
    <li key={i.uuid} className={cn("flex gap-4 border-b border-black/10 py-5", !i.available && "opacity-60")}>
      <input
        type="checkbox"
        aria-label={i.product.name}
        className="mt-1 h-5 w-5 shrink-0 accent-black"
        checked={i.is_selected && i.available}
        disabled={!i.available}
        onChange={(e) => run(() => update(i.uuid, { is_selected: e.target.checked }))}
      />
      <Link to={`/product/${i.product.slug}`} className="h-28 w-20 shrink-0 overflow-hidden bg-cd-bg">
        {i.product.image_url ? (
          <img src={i.product.image_url} alt={i.product.name} className="h-full w-full object-cover" />
        ) : (
          <ImagePlaceholder name={i.product.name} />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row">
        <div className="min-w-0">
          <Link to={`/product/${i.product.slug}`} className="block text-sm font-bold">
            {i.product.name}
          </Link>
          <p className="mt-1 text-xs text-cd-gray">
            {t("product.size")} : {i.variant.size ?? "-"}
          </p>
          <p className="text-xs text-cd-gray">
            {t("product.colour")} : {i.variant.color_code} {i.variant.color_name}
          </p>
          {!i.available && <p className="mt-1 text-xs font-semibold text-cd-accent">{t("common.soldOutLong")}</p>}
          <p className="mt-1 text-xs">{rupiah(i.unit_price)}</p>
        </div>
        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
          <div className="inline-flex items-center border border-black/30">
            <button
              className="h-11 w-11 text-lg"
              aria-label="-"
              disabled={i.quantity <= 1}
              onClick={() => run(() => update(i.uuid, { quantity: i.quantity - 1 }))}
            >
              −
            </button>
            <span className="w-8 text-center text-sm">{i.quantity}</span>
            <button
              className="h-11 w-11 text-lg"
              aria-label="+"
              disabled={i.quantity >= i.stock}
              onClick={() => run(() => update(i.uuid, { quantity: i.quantity + 1 }))}
            >
              +
            </button>
          </div>
          <p className="text-sm font-bold">{rupiah(i.line_total)}</p>
          <div className="flex gap-4 text-xs">
            <button className="min-h-11 underline" onClick={() => run(() => moveToWishlist(i.uuid))}>
              {t("cart.moveToWishlist")}
            </button>
            <button className="min-h-11 text-cd-accent underline" onClick={() => run(() => remove(i.uuid))}>
              {t("cart.delete")}
            </button>
          </div>
        </div>
      </div>
    </li>
  );

  return (
    <>
      <PageMeta title="Cart | C.Dreams" description="Your cart" />
      <div className="mx-auto max-w-[1100px] px-4 py-8 md:px-8 md:py-12">
        <h1 className="mb-6 border-b border-black/20 pb-4 text-2xl font-bold uppercase">{t("cart.title")}</h1>

        {error && (
          <p role="alert" className="mb-4 text-xs text-cd-accent">
            {error}
          </p>
        )}

        {loading && items.length === 0 ? (
          <div className="h-40 animate-pulse bg-cd-bg" />
        ) : items.length === 0 ? (
          <div className="py-20 text-center">
            <p className="mb-6 text-sm text-cd-gray">{t("cart.empty")}</p>
            <Link to="/shop" className="inline-flex min-h-11 items-center bg-black px-8 text-xs font-semibold uppercase text-white">
              {t("common.backToShop")}
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
            <section>
              <ul>{items.map(line)}</ul>
              <button className="mt-4 min-h-11 text-xs font-semibold uppercase underline" onClick={() => run(clear)}>
                {t("cart.deleteAll")}
              </button>
            </section>

            <aside className="h-fit border border-black/20 p-5 lg:sticky lg:top-24">
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt>{t("cart.subtotal")} ({summary.selected_count})</dt>
                  <dd>{rupiah(summary.subtotal)}</dd>
                </div>
                <div className="flex justify-between text-cd-gray">
                  <dt>{t("cart.shipping")}</dt>
                  <dd>{t("cart.atCheckout")}</dd>
                </div>
                <div className="flex justify-between border-t border-black/10 pt-3 text-base font-bold">
                  <dt>{t("cart.total")}</dt>
                  <dd>{rupiah(summary.subtotal)}</dd>
                </div>
              </dl>
              {summary.selected_count > 0 ? (
                <Link to="/checkout" className="mt-5 flex min-h-12 w-full items-center justify-center bg-black text-xs font-semibold uppercase text-white">
                  {t("cart.checkout")}
                </Link>
              ) : (
                <button disabled className="mt-5 min-h-12 w-full bg-black text-xs font-semibold uppercase text-white disabled:opacity-40">
                  {t("cart.checkout")}
                </button>
              )}
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
