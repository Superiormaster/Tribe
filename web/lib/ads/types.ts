export type AdLocation =
  | "in_feed"
  | "community_feed"
  | "sports"
  | "challenges"
  | "full_page";

export type AdType =
  | "custom"
  | "adsense"
  | "monetag"
  | "adsterra"
  | "html";

export interface Ad {
  id: number;
  name: string;
  location: AdLocation;
  type: AdType;
  title: string;
  image_url: string | null;
  target_url: string;
  html_code: string | null;
  priority: number;
  internal: boolean;
}

export interface AdminAd extends Ad {
  active: boolean;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
  click_count: number;
}

export interface AdListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Ad[];
}

export interface AdminAdListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: AdminAd[];
}