import type {
  PostCardData
} from "@/components/PostCard";

export type PremiumType =
  | "single"
  | "collection"
  | "course"
  | "program";

export type PremiumStatus =
  | "draft"
  | "published"
  | "archived";

export type PurchaseStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded";

export type PurchaseState =
  | "idle"
  | "creating"
  | "checkout"
  | "verifying"
  | "success"
  | "failed";

export type PaymentStatus =
  | "pending"
  | "success"
  | "failed"
  | "refunded";

export interface PremiumCreator {
  id: number;
  username?: string | null;
  display_name?: string | null;
  avatar?: string | null;
}

export interface CreatorPremiumPurchaseStats {
  total_sales: number;
  total_revenue: string;
  total_trbc_revenue: string;
}

export interface CreatorPremiumPurchasesResponse {
  currency: string;

  stats: CreatorPremiumPurchaseStats;

  purchases: CreatorPremiumPurchase[];
}

export interface CreatorPremium {
  id: number;
  creator: PremiumCreator;
  creator_id: number;
  creator_username?: string | null;

  title: string;
  slug: string;
  description: string;

  premium_type: PremiumType;

  price: string;
  currency: string;

  cover_image?: string | null;

  cover_media?: PremiumMedia | null;
  video_media?: PremiumMedia | null;

  status: PremiumStatus;

  published_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PremiumMedia {
  id: number;
  media_id: string;
  original_url: string | null;
  thumbnail_url?: string | null;
  media_type: "image" | "video" | "audio" | "gif" | "sticker";
  content_type: string;
  size: number;
  duration?: number | null;
  status: string;
}

export interface CreateCreatorPremiumRequest {
  title: string;
  description: string;
  premium_type: PremiumType;
  price: string;
  currency: string;

  cover_media_id?: number | null;
  video_media_id?: number | null;
}

export interface PremiumAccess {
  premium_id: number;
  has_access: boolean;
}

export interface CreatorPremiumPurchase {
  id: number;
  buyer: number;
  premium: number;
  creator: number;

  amount: string;
  currency: string;

  status: PurchaseStatus;

  payment_reference: string;

  purchased_at?: string | null;
  created_at?: string;
}

export interface StartPremiumPurchaseResponse {
  detail: string;
  purchase: CreatorPremiumPurchase;
  payment_required: boolean;
}

export interface PremiumContentItem {
  id: number;
  position: number;
  created_at: string;
  post: PostCardData;
}

export interface PremiumContentResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: PremiumContentItem[];
}

export interface CreatePremiumContentResponse {
  id: number;
  position: number;
  created_at: string;
  post: PostCardData;
}

export interface TribePremiumTRBCQuote {
  payment_method: "trbc";
  plan_id: number;
  plan_name: string;

  price: string;
  price_currency: string;
  price_usd: string;

  required_trbc: string;
  trbc_currency: "TRBC";

  reward_balance: string;
  purchased_balance: string;
  total_balance: string;

  sufficient_balance: boolean;
}

export interface CreatorPremiumTRBCQuote {
  payment_method: "trbc";
  premium_id: number;
  title: string;
  creator_id: number;
  
  price: string;
  price_currency: string;
  price_usd: string;
  
  required_trbc: string;
  trbc_currency: "TRBC";
  
  purchased_balance: string;
  reward_balance: string;
  earnings_balance: string;
  total_balance: string;
  
  sufficient_balance: boolean;
  already_purchased: boolean;
}

export interface CreatorPremiumTRBCPurchaseResponse {
  success: boolean;
  payment_method: "trbc";
  reference: string;
  
  purchase_id: number;
  premium_id: number;
  title: string;
  
  trbc_amount: string;
  trbc_currency: "TRBC";
  platform_fee_trbc: string;
  creator_earnings_credited: string;
  
  buyer_remaining_balance: string;
  creator_earnings_balance: string;
  purchased_at: string;
  
  detail: string;
}

export type PremiumBillingPeriod = "monthly" | "yearly";

export type PremiumSubscriptionStatus =
  | "active"
  | "cancelled"
  | "expired"
  | "past_due";

export interface PremiumPlan {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: string;
  currency: string;
  billing_period: PremiumBillingPeriod;
  features: string[];
}

export interface PremiumSubscription {
  id: number;
  plan: PremiumPlan;
  status: PremiumSubscriptionStatus;
  started_at: string;
  current_period_start: string;
  current_period_end: string;
  cancelled_at?: string | null;
}

export interface MyPremiumSubscriptionResponse {
  has_premium: boolean;
  subscription: PremiumSubscription | null;
}

export interface CancelPremiumSubscriptionResponse {
  detail: string;
  subscription: PremiumSubscription;
}