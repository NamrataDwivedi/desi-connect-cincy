import type { MonetizationPlan } from '../types/database';

export const DEFAULT_MONETIZATION_PLANS: MonetizationPlan[] = [
  {
    id: 'plan-festive-pass-10d',
    slug: 'festive-pass-10d',
    name: 'Festive / Pop-Up Pass',
    tier_type: 'festive_pass',
    description:
      'Short-term, high-visibility 10-day spotlight for Diwali, Holi, Rakhi, Navratri & Eid sellers. Higher per-day seasonal rate with zero recurring subscription.',
    price_cents: 3500,
    currency: 'USD',
    duration_days: 10,
    max_active_listings: 10,
    priority_weight: 80,
    features: [
      '10-day peak festival storefront & up to 10 active listings',
      'Featured placement in Festive Specials tab & Festive Banner',
      'Festival Spotlight badge on all active listings',
      'Direct Order Requests + 1-tap WhatsApp & Phone Call handoff',
      'No recurring subscription — pay only for festivals you sell',
    ],
    is_active: true,
  },
  {
    id: 'plan-monthly-seller',
    slug: 'monthly-seller-regular',
    name: 'Regular Local Seller Plan',
    tier_type: 'monthly_seller',
    description:
      'Lower effective monthly rate for year-round Cincinnati produce growers, tiffin/home bakers, Mehendi artists, tailors, tutors & Indian restaurants.',
    price_cents: 1900,
    currency: 'USD',
    duration_days: 30,
    max_active_listings: 15,
    priority_weight: 40,
    features: [
      '30-day active Verified Seller storefront ($0.63/day effective rate)',
      'Up to 15 concurrent listings across all 4 categories',
      'Direct Order Request / Booking inbox with Accept & Decline tracking',
      '1-tap WhatsApp & Phone Call handoff with prefilled inquiry templates',
      'Views, WhatsApp clicks & order request insights per listing',
    ],
    is_active: true,
  },
  {
    id: 'plan-boost-3d',
    slug: 'boost-deal-3d',
    name: 'Cincinnati Weekend Deals Boost (3 Days)',
    tier_type: 'boost_addon',
    description:
      'Pin one listing to the top of the feed and feature it in the Cincinnati Weekend Deals banner for 72 hours — ideal for biryani drops, produce batches, or open Mehendi slots.',
    price_cents: 900,
    currency: 'USD',
    duration_days: 3,
    max_active_listings: null,
    priority_weight: 120,
    features: [
      '72-hour pinned placement at top of Home & Category feeds',
      'Eligible for the Cincinnati Weekend Deals banner',
      'Highlighted Boosted Deal badge on listing card',
    ],
    is_active: true,
  },
  {
    id: 'plan-boost-7d',
    slug: 'boost-deal-7d',
    name: 'Top Spotlight Boost (7 Days)',
    tier_type: 'boost_addon',
    description:
      'Maximum 7-day visibility boost across Greater Cincinnati neighborhoods with highest feed ranking weight and Featured Deal spotlight.',
    price_cents: 1900,
    currency: 'USD',
    duration_days: 7,
    max_active_listings: null,
    priority_weight: 160,
    features: [
      '7-day highest-priority placement in Home & Category feeds',
      'Featured Deal spotlight ribbon & weekend promo placement',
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
