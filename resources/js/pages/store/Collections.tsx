import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import StyleHitCard from "@/components/store/StyleHitCard";
import api from "@/lib/api";
import type { CollectionData, StyleHitData } from "@/store/collections";

export default function Collections() {
  const { t } = useTranslation("store");
  const [collections, setCollections] = useState<CollectionData[] | null>(null);
  const [hits, setHits] = useState<StyleHitData[]>([]);

  useEffect(() => {
    api.get<{ data: CollectionData[]; style_hints: StyleHitData[] }>("/collections").then((r) => {
      setCollections(r.data.data);
      setHits(r.data.style_hints);
    });
  }, []);

  return (
    <>
      <PageMeta title="Collections | C.Dreams" description={t("collections.intro")} />
      <div className="mx-auto max-w-[1100px] px-4 py-8 md:px-8 md:py-12">
        <h1 className="mb-2 text-2xl font-bold uppercase">{t("collections.title")}</h1>
        <p className="mb-8 text-sm text-cd-gray">{t("collections.intro")}</p>

        {collections === null ? (
          <div className="h-48 animate-pulse bg-cd-bg" />
        ) : collections.length === 0 ? (
          <p className="text-sm text-cd-gray">{t("collections.empty")}</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {collections.map((c) => (
              <Link key={c.uuid} to={`/collections/${c.slug}`} className="group block">
                <div className="aspect-[3/2] overflow-hidden bg-cd-bg">
                  {c.cover_url && <img src={c.cover_url} alt={c.name} className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]" loading="lazy" />}
                </div>
                <h2 className="mt-3 text-lg font-bold uppercase">{c.name}</h2>
                {c.description && <p className="text-sm text-cd-gray">{c.description}</p>}
                <p className="mt-1 text-xs font-semibold uppercase underline">{t("collections.view", { count: c.style_hints_count })}</p>
              </Link>
            ))}
          </div>
        )}

        {hits.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-2 text-xl font-bold uppercase">{t("collections.styleHits")}</h2>
            <p className="mb-2 text-sm text-cd-gray">{t("collections.styleHitsText")}</p>
            {hits.map((h) => (
              <StyleHitCard key={h.uuid} hit={h} />
            ))}
          </section>
        )}
      </div>
    </>
  );
}
