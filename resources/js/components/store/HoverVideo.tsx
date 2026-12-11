import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils";

interface Props {
  /** Video mp4 kecil. Tidak diunduh sebelum dibutuhkan. */
  src: string | null | undefined;
  poster?: string | null;
  /** Gambar yang tampil saat video belum diputar. */
  image?: string | null;
  alt: string;
  className?: string;
  /** "contain" = tampilkan gambar utuh tanpa terpotong (mis. foto satu badan penuh). */
  fit?: "cover" | "contain";
}

/**
 * Gambar yang berubah menjadi video saat di-hover (desktop) atau saat terlihat di layar (layar sentuh).
 * Hemat beban: elemen <video> baru dibuat pada interaksi pertama, tanpa suara, dihentikan saat tidak aktif,
 * dan dimatikan untuk pengguna dengan "reduce motion".
 */
export default function HoverVideo({ src, poster, image, alt, className, fit = "cover" }: Props) {
  const fitClass = fit === "contain" ? "object-contain" : "object-cover";
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [armed, setArmed] = useState(false); // <video> sudah dipasang
  const [playing, setPlaying] = useState(false);
  const still = image ?? poster ?? null;

  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;
  const enabled = Boolean(src) && !reduce;

  const play = () => {
    if (!enabled) return;
    setArmed(true);
    const v = video.current;
    if (v) void v.play().catch(() => undefined);
  };
  const stop = () => {
    const v = video.current;
    if (!v) return;
    v.pause();
    v.currentTime = 0;
  };

  // Setelah <video> dipasang karena hover pertama, mulai putar.
  useEffect(() => {
    if (armed) {
      const v = video.current;
      if (v) void v.play().catch(() => undefined);
    }
  }, [armed]);

  // Layar sentuh tidak punya hover: putar hanya saat elemen cukup terlihat.
  useEffect(() => {
    if (!enabled || !touch || !box.current) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && e.intersectionRatio >= 0.6 ? play() : stop()), { threshold: [0, 0.6] });
    io.observe(box.current);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, touch]);

  return (
    <div ref={box} className={cn("relative overflow-hidden bg-cd-bg", className)} onMouseEnter={touch ? undefined : play} onMouseLeave={touch ? undefined : stop}>
      {still && <img src={still} alt={alt} className={cn("absolute inset-0 h-full w-full", fitClass)} loading="lazy" />}
      {enabled && armed && (
        <video
          ref={video}
          src={src ?? undefined}
          poster={poster ?? undefined}
          muted
          loop
          playsInline
          preload="auto"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          aria-hidden="true"
          className={cn("absolute inset-0 h-full w-full transition-opacity duration-300", fitClass, playing ? "opacity-100" : "opacity-0")}
        />
      )}
    </div>
  );
}
