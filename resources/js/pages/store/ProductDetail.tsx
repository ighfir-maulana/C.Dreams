import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { apiMessage } from "@/components/store/Field";
import { useAuth } from "@/store/auth";
import { useCart } from "@/store/cart";
import { useLikes } from "@/store/likes";
import PageMeta from "@/components/common/PageMeta";
import ProductCard, { ImagePlaceholder } from "@/components/store/ProductCard";
import SizeChartModal from "@/components/store/SizeChartModal";
import api from "@/lib/api";
import { rupiah } from "@/store/format";
import type { ProductDetailData } from "@/store/types";
import { cn } from "@/utils";

export default function ProductDetail() {
  const { slug } = useParams();
  const { t } = useTranslation("store");
  const [product, setProduct] = useState<ProductDetailData | null>(null);
  const [error, setError] = useState(false);
  const [imageIdx, setImageIdx] = useState(0);
  const [color, setColor] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [chartOpen, setChartOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeOk, setNoticeOk] = useState(false);
  const { user } = useAuth();
  const { add } = useCart();
  const { isLiked, toggle } = useLikes();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setProduct(null);
    setError(false);
    setImageIdx(0);
    setSize(null);
    setQty(1);
    setNotice("");
    api
      .get<{ data: ProductDetailData }>(`/products/${slug}`)
      .then((r) => {
        setProduct(r.data.data);
        const first = r.data.data.variants.find((v) => v.stock > 0) ?? r.data.data.variants[0];
        setColor(first?.color_code ?? first?.color_name ?? null);
      })
      .catch(() => setError(true));
  }, [slug]);

  const colors = useMemo(() => {
    const map = new Map<string, { key: string; name: string; code: string | null; hex: string | null }>();
    product?.variants.forEach((v) => {
      const key = v.color_code ?? v.color_name ?? "-";
      if (!map.has(key)) map.set(key, { key, name: v.color_name ?? "-", code: v.color_code, hex: v.color_hex });
    });
    return [...map.values()];
  }, [product]);

  const sizes = useMemo(
    () => product?.variants.filter((v) => (v.color_code ?? v.color_name ?? "-") === color) ?? [],
    [product, color],
  );
  const variant = sizes.find((v) => v.size === size) ?? null;

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="mb-6 text-sm">{t("common.loadError")}</p>
        <Link to="/shop" className="text-xs font-semibold uppercase underline">
          {t("common.backToShop")}
        </Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-8 md:grid-cols-2 md:px-8">
        <div className="aspect-[3/4] animate-pulse bg-cd-bg" />
        <div className="h-64 animate-pulse bg-cd-bg" />
      </div>
    );
  }

  const onSale = product.sale_price !== null;
  const price = variant?.price ?? product.display_price;
  const maxQty = variant ? Math.max(variant.stock, 1) : 1;
  const selectedColor = colors.find((c) => c.key === color);

  const toLogin = () => navigate("/login", { state: { from: location.pathname } });

  /** Tambah ke keranjang (buyNow = lanjut ke keranjang). Memvalidasi login dan ukuran lebih dulu. */
  const addToCart = async (buyNow: boolean) => {
    setNoticeOk(false);
    if (!variant) return setNotice(t("common.pickSize"));
    if (!user) return toLogin();
    try {
      if (buyNow) return navigate("/checkout", { state: { buyNow: { variant_uuid: variant.uuid, quantity: qty } } });
      await add(variant.uuid, qty);
      setNoticeOk(true);
      setNotice(t("product.addedToCart"));
    } catch (e) {
      setNotice(apiMessage(e, t("auth.genericError")));
    }
  };

  const saveToWishlist = async () => {
    setNoticeOk(false);
    if (!variant) return setNotice(t("common.pickSize"));
    if (!user) return toLogin();
    try {
      await api.post("/wishlist", { variant_uuid: variant.uuid });
      setNoticeOk(true);
      setNotice(t("product.savedToWishlist"));
    } catch (e) {
      setNotice(apiMessage(e, t("auth.genericError")));
    }
  };

  const onHeart = async () => {
    if (!(await toggle(product.slug))) toLogin();
  };

  return (
    <>
      <PageMeta title={`${product.name} | C.Dreams`} description={product.description ?? product.name} />
      <div className="mx-auto max-w-[1440px] px-4 py-6 md:px-8 md:py-10">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
          {/* Galeri */}
          <div className="flex flex-col-reverse gap-3 md:flex-row md:items-start md:gap-4">
            {product.images.length > 1 && (
              <div
                role="tablist"
                aria-label={product.name}
                className="flex gap-3 overflow-x-auto p-1 md:max-h-[80vh] md:flex-col md:overflow-y-auto md:overflow-x-visible"
              >
                {product.images.map((img, i) => (
                  <button
                    key={img.url}
                    role="tab"
                    aria-selected={i === imageIdx}
                    aria-label={`${product.name} ${i + 1}`}
                    onClick={() => setImageIdx(i)}
                    onMouseEnter={() => setImageIdx(i)}
                    onKeyDown={(e) => {
                      const n = product.images.length;
                      if (["ArrowDown", "ArrowRight"].includes(e.key)) setImageIdx((i + 1) % n);
                      else if (["ArrowUp", "ArrowLeft"].includes(e.key)) setImageIdx((i - 1 + n) % n);
                      else return;
                      e.preventDefault();
                      (e.currentTarget.parentElement?.children[["ArrowDown", "ArrowRight"].includes(e.key) ? (i + 1) % n : (i - 1 + n) % n] as HTMLElement)?.focus();
                    }}
                    className={cn(
                      "aspect-[4/5] w-20 shrink-0 overflow-hidden bg-cd-bg shadow-md transition md:w-24",
                      i === imageIdx ? "ring-2 ring-black ring-offset-2" : "opacity-80 hover:opacity-100",
                    )}
                  >
                    <img src={img.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <div className="aspect-[3/4] w-full flex-1 overflow-hidden bg-cd-bg">
              {product.images[imageIdx] ? (
                <img
                  key={product.images[imageIdx].url}
                  src={product.images[imageIdx].url}
                  alt={product.images[imageIdx].alt ?? product.name}
                  className="h-full w-full animate-[fadeIn_.25s_ease-out] object-cover"
                />
              ) : (
                <ImagePlaceholder name={product.name} />
              )}
            </div>
          </div>

          {/* Info */}
          <div>
            <div className="flex items-start justify-between gap-4">
              <h1 className="text-2xl font-bold leading-tight md:text-3xl">{product.name}</h1>
              <p className="whitespace-nowrap text-2xl font-bold leading-tight md:text-3xl">
                {onSale && !variant && (
                  <span className="mr-2 text-base font-normal text-cd-gray line-through">{rupiah(product.price)}</span>
                )}
                <span className={onSale ? "text-cd-accent" : ""}>{rupiah(price)}</span>
              </p>
            </div>

            {product.details && (
              <div className="mt-5">
                <h2 className="mb-2 text-xs font-bold uppercase">{t("product.details")}</h2>
                <ul className="space-y-1 text-xs text-cd-secondary">
                  {Object.entries(product.details).map(([k, v]) => (
                    <li key={k}>
                      <span className="font-semibold">{k}:</span> {v}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Warna */}
            {colors.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-xs font-bold uppercase">
                  {t("product.colour")}
                  {selectedColor && (
                    <span className="ml-2 font-normal normal-case">
                      {selectedColor.code} {selectedColor.name}
                    </span>
                  )}
                </p>
                <div className="flex gap-2">
                  {colors.map((c) => (
                    <button
                      key={c.key}
                      title={`${c.code ?? ""} ${c.name}`.trim()}
                      aria-label={c.name}
                      aria-pressed={c.key === color}
                      onClick={() => {
                        setColor(c.key);
                        setSize(null);
                      }}
                      className={cn(
                        "h-9 w-9 rounded-full border-2 p-0.5",
                        c.key === color ? "border-black" : "border-transparent",
                      )}
                    >
                      <span className="block h-full w-full rounded-full border border-black/10" style={{ backgroundColor: c.hex ?? "#ccc" }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Ukuran */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold uppercase">{t("product.size")}</p>
                {product.size_chart && (
                  <button onClick={() => setChartOpen(true)} className="min-h-11 text-xs font-semibold underline">
                    {t("product.sizeChart")}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {sizes.map((v) => {
                  const out = v.stock <= 0;
                  return (
                    <button
                      key={v.uuid}
                      disabled={out}
                      aria-pressed={v.size === size}
                      onClick={() => {
                        setSize(v.size);
                        setQty(1);
                        setNotice("");
                      }}
                      className={cn(
                        "h-11 min-w-11 border px-3 text-xs font-semibold",
                        v.size === size ? "border-black bg-black text-white" : "border-black/30 hover:border-black",
                        out && "cursor-not-allowed text-cd-gray-light line-through hover:border-black/30",
                      )}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>
              {variant && <p className="mt-2 text-xs text-cd-gray">{variant.stock} pcs</p>}
            </div>

            {/* Jumlah */}
            <div className="mt-6">
              <p className="mb-2 text-xs font-bold uppercase">{t("product.quantity")}</p>
              <div className="inline-flex items-center border border-black/30">
                <button className="h-11 w-11 text-lg" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="-">
                  −
                </button>
                <span className="w-10 text-center text-sm">{qty}</span>
                <button className="h-11 w-11 text-lg" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="+">
                  +
                </button>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <button
                onClick={() => addToCart(false)}
                className="min-h-12 w-full border border-black text-xs font-semibold uppercase hover:bg-cd-bg"
              >
                {t("product.addToCart")}
              </button>
              <button
                onClick={() => addToCart(true)}
                className="min-h-12 w-full bg-black text-xs font-semibold uppercase text-white hover:bg-cd-secondary"
              >
                {t("product.buyNow")}
              </button>
              <div className="flex items-center justify-between text-xs">
                <button type="button" onClick={saveToWishlist} className="min-h-11 font-semibold underline">
                  {t("product.saveForLater")}
                </button>
                <button type="button" onClick={onHeart} aria-pressed={isLiked(product.slug)} className="flex min-h-11 items-center gap-1 font-semibold">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill={isLiked(product.slug) ? "#ff0000" : "none"} stroke={isLiked(product.slug) ? "#ff0000" : "currentColor"} strokeWidth="2">
                    <path d="M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6a5.4 5.4 0 0 1 9.3 6c-2.3 4.4-9.3 9-9.3 9z" />
                  </svg>
                  {t("product.like")}
                </button>
              </div>
              {notice && (
                <p role="status" className={noticeOk ? "text-xs text-green-700" : "text-xs text-cd-accent"}>
                  {notice}
                  {noticeOk && (
                    <>
                      {" "}
                      <Link to={notice === t("product.addedToCart") ? "/cart" : "/account/wishlist"} className="font-semibold underline">
                        {notice === t("product.addedToCart") ? t("nav.cart") : t("nav.wishlist")}
                      </Link>
                    </>
                  )}
                </p>
              )}
            </div>

            {product.description && (
              <div className="mt-8">
                <h2 className="mb-2 text-xs font-bold uppercase">{t("product.description")}</h2>
                <p className="text-xs leading-relaxed text-cd-secondary">{product.description}</p>
              </div>
            )}
          </div>
        </div>

        {product.related.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 border-b border-black/20 pb-3 text-lg font-bold uppercase">{t("product.mayAlsoLike")}</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {product.related.map((p) => (
                <ProductCard key={p.uuid} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {chartOpen && product.size_chart && (
        <SizeChartModal chart={product.size_chart} onClose={() => setChartOpen(false)} />
      )}
    </>
  );
}
