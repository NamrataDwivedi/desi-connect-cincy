export type UserRole = 'customer' | 'seller' | 'admin';

export type SellerVerificationStatus =
  | 'unsubmitted'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type ListingCategory =
  | 'festive_specials'
  | 'produce_home_kitchen'
  | 'local_services'
  | 'restaurant_offers';

export type ListingStatus = 'draft' | 'published' | 'paused' | 'expired' | 'archived';

export type FulfillmentType =
  | 'pickup'
  | 'local_delivery'
  | 'dine_in'
  | 'in_person_service';

export type OrderRequestStatus =
  | 'pending'
  | 'accepted'
  | 'completed'
  | 'declined'
  | 'cancelled';

export type MonetizationTierType = 'festive_pass' | 'monthly_seller' | 'boost_addon';

export type SubscriptionStatus = 'pending_payment' | 'active' | 'expired' | 'cancelled';

export type BoostStatus = 'pending_payment' | 'active' | 'expired' | 'cancelled';

export type ListingEventType = 'view' | 'whatsapp_click' | 'order_request' | 'share';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  whatsapp_number: string | null;
  neighborhood: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface SellerProfile {
  id: string;
  business_name: string;
  tagline: string | null;
  description: string | null;
  primary_category: ListingCategory;
  neighborhood: string;
  city: string;
  phone_number?: string | null;
  whatsapp_number: string;
  instagram_handle: string | null;
  website_url: string | null;
  verification_status: SellerVerificationStatus;
  verification_doc_url: string | null;
  verification_notes: string | null;
  cottage_food_acknowledged?: boolean;
  rejection_reason: string | null;
  verified_at: string | null;
  verified_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SellerVerificationSubmissionRecord {
  id: string;
  seller_id: string;
  legal_full_name: string;
  private_street_address: string;
  zip_code: string;
  id_proof_storage_path: string | null;
  address_proof_storage_path: string | null;
  cottage_food_acknowledged: boolean;
  reviewer_notes: string | null;
  submitted_at: string;
}

export interface FeaturedBanner {
  id: string;
  slug: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  target_category: ListingCategory | null;
  accent_hex: string;
  priority: number;
  is_active: boolean;
}

export interface MonetizationPlan {
  id: string;
  slug: string;
  name: string;
  tier_type: MonetizationTierType;
  description: string;
  price_cents: number;
  currency: string;
  duration_days: number;
  max_active_listings: number | null;
  priority_weight: number;
  features: string[];
  is_active: boolean;
}

export interface SellerSubscription {
  id: string;
  seller_id: string;
  plan_id: string;
  status: SubscriptionStatus;
  starts_at: string;
  ends_at: string;
  amount_paid_cents: number;
  payment_provider: string;
  payment_reference: string | null;
  notes: string | null;
  created_at: string;
  plan?: MonetizationPlan;
}

export interface MarketplaceListing {
  id: string;
  seller_id: string;
  category: ListingCategory;
  title: string;
  description: string;
  price_cents: number | null;
  original_price_cents: number | null;
  price_label: string | null;
  deal_badge: string | null;
  neighborhood: string;
  fulfillment_types: FulfillmentType[];
  available_from: string | null;
  available_until: string | null;
  image_urls: string[];
  contact_whatsapp: string;
  contact_phone?: string;
  is_festive_spotlight: boolean;
  status: ListingStatus;
  views_count: number;
  whatsapp_clicks_count: number;
  order_requests_count: number;
  created_at: string;
  seller_business_name: string;
  seller_tagline: string | null;
  seller_neighborhood: string;
  seller_verification_status: SellerVerificationStatus;
  seller_verified_at: string | null;
  is_boosted: boolean;
  boost_priority: number;
  active_seller_tier: MonetizationTierType | null;
}

export interface ListingBoost {
  id: string;
  listing_id: string;
  seller_id: string;
  plan_id: string;
  status: BoostStatus;
  priority_weight: number;
  starts_at: string;
  ends_at: string;
  amount_paid_cents: number;
  payment_reference: string | null;
  created_at: string;
}

export interface OrderRequest {
  id: string;
  listing_id: string;
  seller_id: string;
  customer_id: string;
  quantity: number;
  fulfillment_type: FulfillmentType;
  requested_date: string | null;
  customer_name: string;
  customer_phone: string;
  notes: string | null;
  status: OrderRequestStatus;
  seller_response: string | null;
  whatsapp_handoff_used: boolean;
  created_at: string;
  updated_at: string;
  // Hydrated UI metadata
  listing_title?: string;
  listing_price_label?: string | null;
  seller_business_name?: string;
  seller_whatsapp?: string;
}
