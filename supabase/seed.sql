-- =============================================================================
-- Desi Connect Cincy - Seed Data
-- Monetization Tiers:
--   1. Short-term Festive Pass (higher seasonal rate)
--   2. Regular Monthly Seller Plan
--   3. Visibility / Boosted Deals (per-listing add-ons)
-- =============================================================================

insert into public.monetization_plans (
  slug,
  name,
  tier_type,
  description,
  price_cents,
  currency,
  duration_days,
  max_active_listings,
  priority_weight,
  features,
  is_active
)
values
  (
    'festive-pass-14d',
    'Short-Term Festive Pass',
    'festive_pass',
    'High-visibility 14-day seasonal pass for Diwali, Holi, Navratri, Raksha Bandhan, Eid & festival pop-ups. Higher short-term rate with no recurring commitment.',
    4900,
    'USD',
    14,
    10,
    80,
    '[
      "14-day peak festival storefront & up to 10 active listings",
      "Featured placement in Festive Specials tab",
      "Festival Spotlight badge on all active listings",
      "Direct Order Requests + 1-tap WhatsApp handoff",
      "Zero recurring subscription — renew only for the festivals you sell"
    ]'::jsonb,
    true
  ),
  (
    'monthly-seller-regular',
    'Regular Monthly Seller Plan',
    'monthly_seller',
    'Everyday storefront for Cincinnati home kitchens, local produce growers, Mehendi & service providers, and Indian restaurants.',
    2900,
    'USD',
    30,
    15,
    40,
    '[
      "30-day active Verified Seller storefront",
      "Up to 15 concurrent listings across all 4 categories",
      "Direct Order Request inbox & customer status updates",
      "1-tap WhatsApp handoff with prefilled inquiry templates",
      "Monthly views, WhatsApp clicks & order request insights"
    ]'::jsonb,
    true
  ),
  (
    'boost-deal-3d',
    'Weekend Deal Boost (3 Days)',
    'boost_addon',
    'Pin one listing near the top of the Home & Category feeds for 72 hours — ideal for weekend biryani, fresh curry leaves, or last-minute Mehendi slots.',
    900,
    'USD',
    3,
    null,
    120,
    '[
      "72-hour priority boost in Home Feed & Category tab",
      "Highlighted Boosted Deal badge on listing card",
      "Great for weekend specials & limited-batch home kitchen drops"
    ]'::jsonb,
    true
  ),
  (
    'boost-deal-7d',
    'Top Spotlight Boost (7 Days)',
    'boost_addon',
    'Maximum 7-day visibility boost across Greater Cincinnati neighborhoods with top-of-feed placement and Featured Deal tag.',
    1900,
    'USD',
    7,
    null,
    160,
    '[
      "7-day top-priority placement in Home & Category feeds",
      "Featured Deal spotlight ribbon & priority ranking",
      "Best value for restaurant promotions & festival pre-orders"
    ]'::jsonb,
    true
  )
on conflict (slug) do update set
  name = excluded.name,
  tier_type = excluded.tier_type,
  description = excluded.description,
  price_cents = excluded.price_cents,
  duration_days = excluded.duration_days,
  max_active_listings = excluded.max_active_listings,
  priority_weight = excluded.priority_weight,
  features = excluded.features,
  is_active = excluded.is_active;

-- -----------------------------------------------------------------------------
-- Optional: Promoting an Admin User (run in Supabase SQL Editor)
-- -----------------------------------------------------------------------------
-- update public.profiles
-- set role = 'admin'
-- where id = '<YOUR_AUTH_USER_UUID>';
