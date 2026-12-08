export interface OrderItemData {
  product_name: string;
  size: string | null;
  color: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  image_url: string | null;
}

export interface OrderPayment {
  channel: string | null;
  va_number: string | null;
  status: "pending" | "paid" | "failed" | "expired";
  amount: number;
  expires_at: string | null;
  paid_at: string | null;
  failure_reason: string | null;
  simulation_enabled?: boolean;
}

export type OrderStatus = "pending_payment" | "paid" | "processing" | "shipped" | "completed" | "cancelled" | "expired";

export interface OrderData {
  uuid: string;
  invoice: string;
  status: OrderStatus;
  subtotal: number;
  discount_total: number;
  shipping_cost: number;
  grand_total: number;
  voucher_code: string | null;
  tracking_number: string | null;
  expires_at: string | null;
  paid_at: string | null;
  created_at: string | null;
  items: OrderItemData[];
  timeline: { status: OrderStatus; note: string | null; at: string | null }[];
  recipient_name?: string;
  phone?: string;
  email?: string;
  shipping_address?: string;
  payment?: OrderPayment | null;
}

export interface CheckoutPreview {
  items: OrderItemData[];
  subtotal: number;
  discount_total: number;
  shipping_cost: number;
  grand_total: number;
  voucher_code: string | null;
}

export interface BuyNow {
  variant_uuid: string;
  quantity: number;
}

export function formatDateTime(iso: string | null, lang: string): string {
  if (!iso) return "-";
  return new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}
