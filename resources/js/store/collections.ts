import type { ProductCardData } from "./types";

export interface CollectionData {
  uuid: string;
  slug: string;
  name: string;
  description: string | null;
  cover_url: string | null;
  preview_video_url?: string | null;
  preview_video_poster?: string | null;
  style_hints_count: number;
  featured_product?: ProductCardData | null;
}

export interface StyleHitData {
  uuid: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  video_url?: string | null;
  video_poster?: string | null;
  collection: { slug: string; name: string } | null;
  items: ProductCardData[];
}
