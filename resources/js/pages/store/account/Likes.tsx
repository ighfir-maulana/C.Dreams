import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import ProductCard from "@/components/store/ProductCard";
import api from "@/lib/api";
import { useLikes } from "@/store/likes";
import type { ProductCardData } from "@/store/types";

export default function Likes() {
  const { t } = useTranslation("store");
  const { likedSlugs } = useLikes();
  const [products, setProducts] = useState<ProductCardData[] | null>(null);

  // Muat ulang saat daftar like berubah (mis. hati dilepas dari kartu ini).
  useEffect(() => {
    api.get<{ data: ProductCardData[] }>("/likes").then((r) => setProducts(r.data.data));
  }, [likedSlugs]);

  return (
    <div>
      <h2 className="mb-4 text-lg font-bold uppercase">{t("nav.likes")}</h2>
      {products === null ? (
        <div className="h-40 animate-pulse bg-cd-bg" />
      ) : products.length === 0 ? (
        <div className="py-10 text-sm text-cd-gray">
          <p className="mb-4">{t("likes.empty")}</p>
          <Link to="/shop" className="font-semibold underline">{t("common.backToShop")}</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {products.map((p) => <ProductCard key={p.uuid} product={p} />)}
        </div>
      )}
    </div>
  );
}
