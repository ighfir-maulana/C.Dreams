import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import ProductCard from "@/components/store/ProductCard";
import HoverVideo from "@/components/store/HoverVideo";
import type { StyleHitData } from "@/store/collections";

/** Satu "Style Hit": foto look + daftar item outfit yang bisa dibeli. */
export default function StyleHitCard({ hit }: { hit: StyleHitData }) {
  const { t } = useTranslation("store");
  return (
    <article className="border-t border-black/20 py-8">
      <div className="grid gap-6 md:grid-cols-[280px_1fr]">
        <div>
          <HoverVideo src={hit.video_url} poster={hit.video_poster} image={hit.cover_url} alt={hit.title} fit="contain" className="aspect-[3/4] max-h-[560px] w-full" />
          <h3 className="mt-3 text-lg font-bold uppercase">{hit.title}</h3>
          {hit.collection && (
            <Link to={`/collections/${hit.collection.slug}`} className="text-xs underline">
              {hit.collection.name}
            </Link>
          )}
          {hit.description && <p className="mt-2 text-sm text-cd-gray">{hit.description}</p>}
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase text-cd-gray">{t("collections.outfit", { count: hit.items.length })}</p>
          {hit.items.length === 0 ? (
            <p className="text-sm text-cd-gray">{t("collections.noItems")}</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {hit.items.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
