import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { apiMessage } from "@/components/store/Field";
import { ImagePlaceholder } from "@/components/store/ProductCard";
import api from "@/lib/api";
import { rupiah } from "@/store/format";
import { useCart } from "@/store/cart";

interface WishRow {
  variant_uuid: string;
  unit_price: number;
  available: boolean;
  variant: { size: string | null; color_name: string | null; color_code: string | null };
  product: { slug: string; name: string; image_url: string | null };
}

export default function Wishlist() {
  const { t } = useTranslation("store");
  const { add } = useCart();
  const [rows, setRows] = useState<WishRow[] | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(
    () => api.get<{ data: WishRow[] }>("/wishlist").then((r) => setRows(r.data.data)),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const moveToCart = async (w: WishRow) => {
    setMessage("");
    try {
      await add(w.variant_uuid);
      await api.delete(`/wishlist/${w.variant_uuid}`);
      await load();
      setMessage(t("wishlist.movedToCart"));
    } catch (e) {
      setMessage(apiMessage(e, t("auth.genericError")));
    }
  };

  return (
    <div>
      <h2 className="mb-4 text-lg font-bold uppercase">{t("nav.wishlist")}</h2>
      {message && <p role="status" className="mb-3 text-xs">{message}</p>}
      {rows === null ? (
        <div className="h-40 animate-pulse bg-cd-bg" />
      ) : rows.length === 0 ? (
        <p className="py-10 text-sm text-cd-gray">{t("wishlist.empty")}</p>
      ) : (
        <ul>
          {rows.map((w) => (
            <li key={w.variant_uuid} className="flex gap-4 border-b border-black/10 py-4">
              <Link to={`/product/${w.product.slug}`} className="h-24 w-20 shrink-0 overflow-hidden bg-cd-bg">
                {w.product.image_url ? <img src={w.product.image_url} alt={w.product.name} className="h-full w-full object-cover" /> : <ImagePlaceholder name={w.product.name} />}
              </Link>
              <div className="flex-1">
                <Link to={`/product/${w.product.slug}`} className="text-sm font-bold">{w.product.name}</Link>
                <p className="text-xs text-cd-gray">{t("product.size")} : {w.variant.size ?? "-"} · {w.variant.color_code} {w.variant.color_name}</p>
                <p className="mt-1 text-xs">{rupiah(w.unit_price)}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-xs">
                  <button disabled={!w.available} className="min-h-11 font-semibold underline disabled:text-cd-gray-light" onClick={() => moveToCart(w)}>
                    {w.available ? t("wishlist.addToCart") : t("common.soldOutLong")}
                  </button>
                  <button className="min-h-11 text-cd-accent underline" onClick={() => api.delete(`/wishlist/${w.variant_uuid}`).then(load)}>
                    {t("cart.delete")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
