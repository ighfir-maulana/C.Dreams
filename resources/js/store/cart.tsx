import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "./auth";

export interface CartItem {
  uuid: string;
  quantity: number;
  is_selected: boolean;
  unit_price: number;
  line_total: number;
  available: boolean;
  stock: number;
  variant: { uuid: string; size: string | null; color_name: string | null; color_code: string | null; color_hex: string | null };
  product: { slug: string; name: string; image_url: string | null };
}

export interface CartSummary {
  count: number;
  selected_count: number;
  subtotal: number;
}

interface CartPayload {
  data: CartItem[];
  summary: CartSummary;
}

interface CartContextValue {
  items: CartItem[];
  summary: CartSummary;
  loading: boolean;
  add: (variantUuid: string, quantity?: number) => Promise<void>;
  update: (uuid: string, changes: { quantity?: number; is_selected?: boolean }) => Promise<void>;
  remove: (uuid: string) => Promise<void>;
  clear: () => Promise<void>;
  moveToWishlist: (uuid: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const EMPTY: CartSummary = { count: 0, selected_count: 0, subtotal: 0 };
const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [summary, setSummary] = useState<CartSummary>(EMPTY);
  const [loading, setLoading] = useState(false);

  const apply = (p: CartPayload) => {
    setItems(p.data);
    setSummary(p.summary);
  };

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      setSummary(EMPTY);
      return;
    }
    setLoading(true);
    try {
      apply((await api.get<CartPayload>("/cart")).data);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      summary,
      loading,
      refresh,
      add: async (variantUuid, quantity = 1) =>
        apply((await api.post<CartPayload>("/cart/items", { variant_uuid: variantUuid, quantity })).data),
      update: async (uuid, changes) => apply((await api.patch<CartPayload>(`/cart/items/${uuid}`, changes)).data),
      remove: async (uuid) => apply((await api.delete<CartPayload>(`/cart/items/${uuid}`)).data),
      clear: async () => apply((await api.delete<CartPayload>("/cart")).data),
      moveToWishlist: async (uuid) =>
        apply((await api.post<CartPayload>(`/cart/items/${uuid}/move-to-wishlist`)).data),
    }),
    [items, summary, loading, refresh],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
