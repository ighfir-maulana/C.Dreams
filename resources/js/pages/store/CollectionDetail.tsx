import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import ProductCard from "@/components/store/ProductCard";
import StyleHitCard from "@/components/store/StyleHitCard";
import api from "@/lib/api";
import type { CollectionData, StyleHitData } from "@/store/collections";

export default function CollectionDetail() {
  const { t } = useTranslation("store");
  const { slug } = useParams();
  const [collection, setCollection] = useState<CollectionData | null>(null);
  const [hits, setHits] = useState<StyleHitData[]>([]);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    setCollection(null);
    setMissing(false);
    api
      .get<{ data: CollectionData; style_hints: StyleHitData[] }>(`/collections/${slug}`)
      .then((r) => {
        setCollection(r.data.data);
        setHits(r.data.style_hints);
      })
      .catch(() => setMissing(true));
  }, [slug]);

  if (missing)
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="mb-6 text-sm text-cd-gray">{t("collections.notFound")}</p>
        <Link to="/collections" className="inline-flex min-h-11 items-center bg-black px-8 text-xs font-semibold uppercase text-white">
          {t("collections.title")}
        </Link>
      </div>
    );
  if (!collection) return <div className="mx-auto h-64 max-w-[1100px] animate-pulse bg-cd-bg" />;

  return (
    <>
      <PageMeta title={`${collection.name} | C.Dreams`} description={collection.description ?? ""} />
      <div className="mx-auto max-w-[1100px] px-4 py-8 md:px-8 md:py-12">
        <Link to="/collections" className="text-xs underline">
          ← {t("collections.title")}
        </Link>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div className="aspect-[3/2] overflow-hidden bg-cd-bg">
            {collection.cover_url && <img src={collection.cover_url} alt={collection.name} className="h-full w-full object-cover" />}
          </div>
          <div className="flex flex-col justify-center">
            <h1 className="text-3xl font-bold uppercase">{collection.name}</h1>
            {collection.description && <p className="mt-3 text-sm text-cd-gray">{collection.description}</p>}
          </div>
        </div>

        {collection.featured_product && (
          <section className="mt-12">
            <h2 className="mb-4 text-sm font-bold uppercase">{t("collections.featured")}</h2>
            <div className="w-48 sm:w-56">
              <ProductCard product={collection.featured_product} />
            </div>
          </section>
        )}

        <section className="mt-12">
          <h2 className="mb-2 text-xl font-bold uppercase">{t("collections.styleHits")}</h2>
          {hits.length === 0 ? <p className="text-sm text-cd-gray">{t("collections.noHits")}</p> : hits.map((h) => <StyleHitCard key={h.uuid} hit={h} />)}
        </section>
      </div>
    </>
  );
}
