import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "@/store/auth";
import { useLikes } from "@/store/likes";
import { rupiah } from "@/store/format";
import type { ProductCardData } from "@/store/types";

/** Placeholder bila foto produk belum diunggah. */
export function ImagePlaceholder({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <div className="flex h-full w-full items-center justify-center bg-cd-bg text-3xl font-bold text-cd-gray-light">
      {initials}
    </div>
  );
}

export default function ProductCard({ product }: { product: ProductCardData }) {
  const onSale = product.sale_price !== null;
  const { user } = useAuth();
  const { isLiked, toggle } = useLikes();
  const navigate = useNavigate();
  const location = useLocation();
  const liked = isLiked(product.slug);

  const onHeart = async () => {
    if (!user) {
      navigate("/login", { state: { from: location.pathname + location.search } });
      return;
    }
    await toggle(product.slug);
  };

  return (
    <article className="group relative">
      <Link to={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-cd-bg">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <ImagePlaceholder name={product.name} />
          )}
          {!product.in_stock && (
            <span className="absolute left-2 top-2 bg-black px-2 py-1 text-[10px] font-semibold uppercase text-white">
              Sold out
            </span>
          )}
          {product.in_stock && onSale && (
            <span className="absolute left-2 top-2 bg-cd-accent px-2 py-1 text-[10px] font-semibold uppercase text-white">
              Sale
            </span>
          )}
        </div>
        <h3 className="mt-3 line-clamp-2 text-xs font-medium">{product.name}</h3>
        <p className="mt-1 text-xs font-semibold">
          {onSale && (
            <span className="mr-2 font-normal text-cd-gray line-through">{rupiah(product.price)}</span>
          )}
          <span className={onSale ? "text-cd-accent" : ""}>{rupiah(product.display_price)}</span>
        </p>
      </Link>
      <button
        type="button"
        onClick={onHeart}
        aria-pressed={liked}
        aria-label="Like"
        className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill={liked ? "#ff0000" : "none"} stroke={liked ? "#ff0000" : "currentColor"} strokeWidth="2">
          <path d="M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6a5.4 5.4 0 0 1 9.3 6c-2.3 4.4-9.3 9-9.3 9z" />
        </svg>
      </button>
    </article>
  );
}
