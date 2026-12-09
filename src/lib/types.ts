export type StoreName = "Shopee" | "Mercado Livre" | "Amazon";

export type OfferCategory = "sapato_feminino" | "utensilios_cozinha" | "extra";

export interface Offer {
  id: string;
  name: string;
  store: StoreName;
  price: number;
  old_price: number | null;
  price_note: string | null;
  affiliate_link: string;
  instagram_post: string;
  product_url: string | null;
  photos: string[];
  video: string | null;
  posted_at: string;
  category: OfferCategory;
  seller: string | null;
  rating: number | null;
  reviews: number | null;
  active: boolean;
  clicks?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProfileSettings {
  handle: string;
  display_name: string;
  bio: string;
  badge_text: string;
  avatar_url: string;
  instagram_connected: boolean;
  instagram_url: string;
  show_ratings: boolean;
  show_instagram_link: boolean;
  show_old_price: boolean;
  updated_at: string;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  key_prefix: string;
  active: boolean;
  created_at: string;
  last_used_at: string | null;
}

export interface StatsOverview {
  period: "today" | "7d" | "30d";
  store: string;
  views: number;
  clicks: number;
  ctr: number;
  active_offers: number;
  paused_offers: number;
  daily: {
    date: string;
    label: string;
    views: number;
    clicks: number;
  }[];
  top_offers: {
    id: string;
    name: string;
    store: StoreName;
    price: number;
    clicks: number;
    share: number;
    active: boolean;
  }[];
  sources: {
    source: string;
    label: string;
    count: number;
    share: number;
  }[];
}
