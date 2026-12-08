import { cn } from "@/utils";

export default function Pagination({
  page,
  last,
  onChange,
}: {
  page: number;
  last: number;
  onChange: (p: number) => void;
}) {
  if (last <= 1) return null;
  const pages = Array.from({ length: last }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === last || Math.abs(p - page) <= 1,
  );
  const btn = "flex h-11 min-w-11 items-center justify-center text-xs font-semibold";

  return (
    <nav className="mt-10 flex items-center justify-center gap-1" aria-label="Pagination">
      <button className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous">
        ‹
      </button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-cd-gray">…</span>}
          <button
            className={cn(btn, p === page && "bg-black text-white")}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
          >
            {p}
          </button>
        </span>
      ))}
      <button className={btn} disabled={page >= last} onClick={() => onChange(page + 1)} aria-label="Next">
        ›
      </button>
    </nav>
  );
}
