import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import Pagination from "@/components/store/Pagination";
import ProductCard from "@/components/store/ProductCard";
import api from "@/lib/api";
import type { CategoryNode, Paginated, ProductCardData } from "@/store/types";
import { cn } from "@/utils";

/** Empat rentang harga tetap sesuai desain Figma. */
const PRICE_BUCKETS = [
  { key: "p1", labelKey: "shop.priceMax50", min: undefined, max: 50000 },
  { key: "p2", labelKey: "shop.price50150", min: 50000, max: 150000 },
  { key: "p3", labelKey: "shop.price150350", min: 150000, max: 350000 },
  { key: "p4", labelKey: "shop.price350", min: 350000, max: undefined },
] as const;

export default function Shop() {
  const { t } = useTranslation("store");
  const [params, setParams] = useSearchParams();
  const [result, setResult] = useState<Paginated<ProductCardData> | null>(null);
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchText, setSearchText] = useState(params.get("q") ?? "");

  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const price = params.get("price") ?? "";
  const stock = params.get("stock") ?? ""; // "in" | "out" | ""
  const sort = params.get("sort") ?? "newest";
  const page = Number(params.get("page") ?? 1);

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next, { replace: true });
  };

  useEffect(() => {
    api.get<{ data: CategoryNode[] }>("/categories").then((r) => setCategories(r.data.data));
  }, []);

  useEffect(() => {
    const bucket = PRICE_BUCKETS.find((b) => b.key === price);
    setLoading(true);
    api
      .get<Paginated<ProductCardData>>("/products", {
        params: {
          q: q || undefined,
          category: category || undefined,
          min_price: bucket?.min,
          max_price: bucket?.max,
          in_stock: stock === "in" ? 1 : stock === "out" ? 0 : undefined,
          sort,
          page,
          per_page: 9,
        },
      })
      .then((r) => setResult(r.data))
      .finally(() => setLoading(false));
  }, [q, category, price, stock, sort, page]);

  const checkbox = "h-4 w-4 accent-black";
  const group = "border border-black/10 p-4";
  const groupTitle = "mb-3 text-xs font-bold uppercase";

  const filters = (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: searchText.trim() || null });
        }}
      >
        <input
          type="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder={t("shop.search")}
          className="h-11 w-full border border-black/20 px-3 text-xs focus:border-black focus:outline-none"
        />
      </form>

      <div className={group}>
        <h3 className={groupTitle}>{t("shop.availability")}</h3>
        {[
          { v: "in", label: t("shop.inStock"), n: result?.facets?.in_stock },
          { v: "out", label: t("shop.outOfStock"), n: result?.facets?.out_of_stock },
        ].map((o) => (
          <label key={o.v} className="flex min-h-9 cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              className={checkbox}
              checked={stock === o.v}
              onChange={() => update({ stock: stock === o.v ? null : o.v })}
            />
            {o.label} {o.n !== undefined && <span className="text-cd-gray">({o.n})</span>}
          </label>
        ))}
      </div>

      <div className={group}>
        <h3 className={groupTitle}>{t("shop.category")}</h3>
        {categories.map((c) => (
          <label key={c.uuid} className="flex min-h-9 cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              className={checkbox}
              checked={category === c.slug}
              onChange={() => update({ category: category === c.slug ? null : c.slug })}
            />
            {c.name} <span className="text-cd-gray">({c.products_count})</span>
          </label>
        ))}
      </div>

      <div className={group}>
        <h3 className={groupTitle}>{t("shop.price")}</h3>
        {PRICE_BUCKETS.map((b) => (
          <label key={b.key} className="flex min-h-9 cursor-pointer items-center gap-2 text-xs">
            <input
              type="radio"
              name="price"
              className={checkbox}
              checked={price === b.key}
              onChange={() => update({ price: b.key })}
            />
            {t(b.labelKey)}
          </label>
        ))}
        {price && (
          <button
            type="button"
            className="mt-2 text-xs underline"
            onClick={() => update({ price: null })}
          >
            ✕ {t("shop.price")}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <PageMeta title="Shop | C.Dreams" description="Browse C.Dreams products" />
      <div className="mx-auto max-w-[1440px] px-4 py-6 md:px-8 md:py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <button
            type="button"
            className="min-h-11 border border-black px-4 text-xs font-semibold uppercase lg:hidden"
            onClick={() => setFiltersOpen(true)}
          >
            Filter
          </button>
          <p className="hidden text-xs text-cd-gray lg:block">
            {result ? t("shop.products", { count: result.meta.total }) : ""}
          </p>
          <label className="flex items-center gap-2 text-xs">
            <span className="hidden font-semibold uppercase sm:inline">{t("shop.sortBy")}</span>
            <select
              value={sort}
              onChange={(e) => update({ sort: e.target.value === "newest" ? null : e.target.value })}
              className="h-11 border border-black/20 bg-white px-2 text-xs"
            >
              <option value="newest">{t("shop.sortNewest")}</option>
              <option value="price_asc">{t("shop.sortPriceAsc")}</option>
              <option value="price_desc">{t("shop.sortPriceDesc")}</option>
              <option value="name">{t("shop.sortName")}</option>
            </select>
          </label>
        </div>

        <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block">{filters}</aside>

          <section>
            {loading && !result ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="aspect-[3/4] animate-pulse bg-cd-bg" />
                ))}
              </div>
            ) : result && result.data.length > 0 ? (
              <div
                className={cn(
                  "grid grid-cols-2 gap-4 transition-opacity md:grid-cols-3 md:gap-6",
                  loading && "opacity-50",
                )}
              >
                {result.data.map((p) => (
                  <ProductCard key={p.uuid} product={p} />
                ))}
              </div>
            ) : (
              <p className="py-20 text-center text-sm text-cd-gray">{t("shop.noResult")}</p>
            )}
            {result && (
              <Pagination
                page={result.meta.current_page}
                last={result.meta.last_page}
                onChange={(p) => update({ page: String(p) })}
              />
            )}
          </section>
        </div>
      </div>

      {/* Filter sebagai drawer di mobile/tablet */}
      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto bg-white p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase">Filter</h2>
              <button className="min-h-11 min-w-11 text-xs font-semibold uppercase" onClick={() => setFiltersOpen(false)}>
                Close
              </button>
            </div>
            {filters}
            <button
              className="mt-4 min-h-11 w-full bg-black text-xs font-semibold uppercase text-white"
              onClick={() => setFiltersOpen(false)}
            >
              {result ? t("shop.products", { count: result.meta.total }) : "OK"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
