export interface ProductCardData {
  uuid: string;
  slug: string;
  name: string;
  price: number;
  sale_price: number | null;
  display_price: number;
  is_new: boolean;
  is_featured: boolean;
  in_stock: boolean;
  image_url: string | null;
  category: { name: string; slug: string } | null;
}

export interface ProductVariant {
  uuid: string;
  sku: string;
  size: string | null;
  color_name: string | null;
  color_code: string | null;
  color_hex: string | null;
  stock: number;
  price: number;
}

export interface SizeChartData {
  slug: string;
  name: string;
  unit: string;
  columns: string[];
  rows: (string | number)[][];
  note: string | null;
}

export interface ProductDetailData extends ProductCardData {
  description: string | null;
  details: Record<string, string> | null;
  images: { url: string; alt: string | null; is_primary: boolean }[];
  variants: ProductVariant[];
  size_chart: SizeChartData | null;
  related: ProductCardData[];
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number; per_page: number };
  facets?: { in_stock: number; out_of_stock: number };
}

export interface CategoryNode {
  uuid: string;
  name: string;
  slug: string;
  products_count: number;
}
