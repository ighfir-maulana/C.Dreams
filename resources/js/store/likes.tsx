import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "./auth";
import type { ProductCardData } from "./types";

interface LikesContextValue {
  isLiked: (slug: string) => boolean;
  /** Mengembalikan false bila belum login (pemanggil mengarahkan ke /login). */
  toggle: (slug: string) => Promise<boolean>;
  likedSlugs: Set<string>;
}

const LikesContext = createContext<LikesContextValue | undefined>(undefined);

export function LikesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) {
      setLiked(new Set());
      return;
    }
    api
      .get<{ data: ProductCardData[] }>("/likes")
      .then((r) => setLiked(new Set(r.data.data.map((p) => p.slug))))
      .catch(() => setLiked(new Set()));
  }, [user]);

  const value = useMemo<LikesContextValue>(
    () => ({
      likedSlugs: liked,
      isLiked: (slug) => liked.has(slug),
      toggle: async (slug) => {
        if (!user) return false;
        const { data } = await api.post<{ liked: boolean }>(`/likes/${slug}/toggle`);
        setLiked((prev) => {
          const next = new Set(prev);
          if (data.liked) next.add(slug);
          else next.delete(slug);
          return next;
        });
        return true;
      },
    }),
    [liked, user],
  );

  return <LikesContext.Provider value={value}>{children}</LikesContext.Provider>;
}

export function useLikes() {
  const ctx = useContext(LikesContext);
  if (!ctx) throw new Error("useLikes must be used within LikesProvider");
  return ctx;
}
