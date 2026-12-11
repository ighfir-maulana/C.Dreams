import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import ProductCard from "@/components/store/ProductCard";
import api from "@/lib/api";
import type { Paginated, ProductCardData } from "@/store/types";

export default function Home() {
  const { t } = useTranslation("store");
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<Paginated<ProductCardData>>("/products", { params: { is_featured: 1, per_page: 4 } })
      .then((r) => setProducts(r.data.data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <PageMeta title="C.Dreams" description="C.Dreams - local fashion with Kalcer taste" />

      {/* Hero: foto dari Figma */}
      <section className="relative flex h-[60vh] min-h-[360px] items-end overflow-hidden bg-black text-white md:h-[70vh]">
        <img src="/images/hero-studio.webp" alt="" className="absolute inset-0 size-full object-cover object-[55%_30%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        <div className="relative mx-auto w-full max-w-[1440px] px-4 pb-12 md:px-8">
          <h1 className="text-3xl font-bold uppercase leading-tight md:text-6xl">
            {t("home.tagline1")}
            <br />
            {t("home.tagline2")}
          </h1>
        </div>
      </section>

      {/* Teks bergerak */}
      <div className="overflow-hidden bg-black py-3 text-white" aria-hidden="true">
        <div className="cd-marquee flex w-max gap-12 text-xs font-semibold uppercase tracking-widest">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i}>
              {t("home.tagline1")} {t("home.tagline2")} ✦
            </span>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-[1440px] px-4 py-10 md:px-8 md:py-14">
        <h2 className="mb-6 text-sm font-bold uppercase">{t("home.products")}</h2>
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse bg-cd-bg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {products.map((p) => (
              <ProductCard key={p.uuid} product={p} />
            ))}
          </div>
        )}
        <div className="mt-10 text-center">
          <Link
            to="/shop"
            className="inline-flex min-h-11 items-center bg-black px-10 text-xs font-semibold uppercase text-white hover:bg-cd-secondary"
          >
            {t("home.viewAll")}
          </Link>
        </div>
      </section>
    </>
  );
}
