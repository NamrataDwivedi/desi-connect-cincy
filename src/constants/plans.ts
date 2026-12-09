import type { MonetizationPlan } from '../types/database';

export const DEFAULT_MONETIZATION_PLANS: MonetizationPlan[] = [
  {
    id: 'plan-festive-pass-14d',
    slug: 'festive-pass-14d',
    name: 'Short-Term Festive Pass',
    tier_type: 'festive_pass',
    description:
      'High-visibility 14-day seasonal pass for Diwali, Holi, Navratri, Raksha Bandhan & Eid pop-ups. Higher short-term rate with zero recurring commitment.',
    price_cents: 4900,
    currency: 'USD',
    duration_days: 14,
    max_active_listings: 10,
    priority_weight: 80,
    features: [
      '14-day peak festival storefront & up to 10 active listings',
      'Featured placement in Festive Specials tab',
      'Festival Spotlight badge on all active listings',
      'Direct Order Requests + 1-tap WhatsApp handoff',
      'No recurring subscription — pay only for festivals you sell',
    ],
    is_active: true,
  },
  {
    id: 'plan-monthly-seller',
    slug: 'monthly-seller-regular',
    name: 'Regular Monthly Seller Plan',
    tier_type: 'monthly_seller',
    description:
      'Everyday Verified Seller storefront for Cincinnati home kitchens, produce growers, Mehendi & local service providers, and Indian restaurants.',
    price_cents: 2900,
    currency: 'USD',
    duration_days: 30,
    max_active_listings: 15,
    priority_weight: 40,
    features: [
      '30-day active Verified Seller storefront',
      'Up to 15 concurrent listings across all 4 categories',
      'Direct Order Request inbox with Accept/Decline tracking',
      '1-tap WhatsApp handoff with prefilled inquiry templates',
      'Views, WhatsApp click & order request counts per listing',
    ],
    is_active: true,
  },
  {
    id: 'plan-boost-3d',
    slug: 'boost-deal-3d',
    name: 'Weekend Deal Boost (3 Days)',
    tier_type: 'boost_addon',
    description:
      'Pin one listing near the top of the Home & Category feeds for 72 hours — great for weekend biryani, fresh produce drops, or open Mehendi slots.',
    price_cents: 900,
    currency: 'USD',
    duration_days: 3,
    max_active_listings: null,
    priority_weight: 120,
    features: [
      '72-hour priority boost in Home Feed & Category list',
      'Highlighted Boosted Deal badge on listing card',
      'Ideal for weekend batches & flash restaurant offers',
    ],
    is_active: true,
  },
  {
    id: 'plan-boost-7d',
    slug: 'boost-deal-7d',
    name: 'Top Spotlight Boost (7 Days)',
    tier_type: 'boost_addon',
    description:
      'Maximum 7-day visibility boost across Greater Cincinnati neighborhoods with top-of-feed placement and Featured Deal ribbon.',
    price_cents: 1900,
    currency: 'USD',
    duration_days: 7,
    max_active_listings: null,
    priority_weight: 160,
    features: [
      '7-day top-priority placement in Home & Category feeds',
      'Featured Deal spotlight ribbon & highest ranking weight',
      'Best value for restaurant promotions & festival pre-orders',
    ],
    is_active: true,
  },
];

export function formatPriceCents(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return 'Contact Seller';
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}
