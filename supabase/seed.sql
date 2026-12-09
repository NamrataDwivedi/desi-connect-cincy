-- =============================================================================
-- Desi Connect Cincy - Seed Data
-- Monetization Tiers (aligned to v1 Cincinnati pricing strategy):
--   1. Short-Term Festive / Pop-Up Pass ($35 / 10 days — higher daily rate, $20-$40 range)
--   2. Regular Local Seller Plan ($19 / 30 days — everyday $15-$25/mo range)
--   3. Cincinnati Weekend Deals & Spotlight Boosts ($9 / 3d, $19 / 7d)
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
    'festive-pass-10d',
    'Festive / Pop-Up Pass',
    'festive_pass',
    'Short-term, high-visibility 10-day spotlight for Diwali, Holi, Rakhi, Navratri & Eid sellers. Higher per-day seasonal rate with zero recurring subscription.',
    3500,
    'USD',
    10,
    10,
    80,
    '[
      "10-day peak festival storefront & up to 10 active listings",
      "Featured placement in Festive Specials tab & Festive Banner",
      "Festival Spotlight badge on all active listings",
      "Direct Order Requests + 1-tap WhatsApp & Call handoff",
      "No recurring subscription — pay only for festivals you sell"
    ]'::jsonb,
    true
  ),
  (
    'monthly-seller-regular',
    'Regular Local Seller Plan',
    'monthly_seller',
    'Lower effective monthly rate for year-round Cincinnati produce growers, tiffin/home bakers, Mehendi artists, tailors, tutors & Indian restaurants.',
    1900,
    'USD',
    30,
    15,
    40,
    '[
      "30-day active Verified Seller storefront ($0.63/day effective rate)",
      "Up to 15 concurrent listings across all 4 categories",
      "Direct Order Request / Booking inbox with Accept & Decline tracking",
      "1-tap WhatsApp & Phone Call handoff with prefilled inquiry templates",
      "Views, WhatsApp clicks & order request insights per listing"
    ]'::jsonb,
    true
  ),
  (
    'boost-deal-3d',
    'Cincinnati Weekend Deals Boost (3 Days)',
    'boost_addon',
    'Pin one listing to the top of the feed and feature it in the Cincinnati Weekend Deals banner for 72 hours — ideal for biryani drops, produce batches, or open Mehendi slots.',
    900,
    'USD',
    3,
    null,
    120,
    '[
      "72-hour pinned placement at top of Home & Category feeds",
      "Eligible for the Cincinnati Weekend Deals banner",
      "Highlighted Boosted Deal badge on listing card"
    ]'::jsonb,
    true
  ),
  (
    'boost-deal-7d',
    'Top Spotlight Boost (7 Days)',
    'boost_addon',
    'Maximum 7-day visibility boost across Greater Cincinnati neighborhoods with highest feed ranking weight and Featured Deal spotlight.',
    1900,
    'USD',
    7,
    null,
    160,
    '[
      "7-day highest-priority placement in Home & Category feeds",
      "Featured Deal spotlight ribbon & weekend promo placement",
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

-- Seed Admin-managed Featured Banners
insert into public.featured_banners (
  slug,
  eyebrow,
  title,
  subtitle,
  target_category,
  accent_hex,
  priority,
  is_active
)
values
  (
    'cincinnati-weekend-deals',
    'CINCINNATI WEEKEND DEALS',
    'Fresh Biryani Packs, Saturday Curry Leaves & Flash Offers',
    'Curated & boosted local deals across Mason, West Chester, Blue Ash & Sharonville.',
    'restaurant_offers',
    '#0F766E',
    20,
    true
  ),
  (
    'festive-specials-spotlight',
    'FESTIVE SPECIALS SPOTLIGHT',
    'Pre-Order Diwali Mithai, Pooja Hampers & Mehendi Slots',
    'Direct Order Requests or 1-tap WhatsApp & Call with Verified Cincinnati Sellers.',
    'festive_specials',
    '#D9531E',
    10,
    true
  )
on conflict (slug) do update set
  eyebrow = excluded.eyebrow,
  title = excluded.title,
  subtitle = excluded.subtitle,
  target_category = excluded.target_category,
  accent_hex = excluded.accent_hex,
  priority = excluded.priority,
  is_active = excluded.is_active;

-- -----------------------------------------------------------------------------
-- Optional: Promoting an Admin User (run in Supabase SQL Editor)
-- -----------------------------------------------------------------------------
-- update public.profiles
-- set role = 'admin'
-- where id = '<YOUR_AUTH_USER_UUID>';
