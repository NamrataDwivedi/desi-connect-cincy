-- =============================================================================
-- Desi Connect Cincy - Migration 0003
-- 1. Private Seller Verification Submissions (ID + local Cincy address proof)
-- 2. Featured Banners (Admin-managed Festive & "Cincinnati Weekend Deals")
-- 3. Supabase Storage Buckets & RLS Policies (listing-photos, seller-verification-docs)
-- 4. Automated Expiry Helper Function (listings, subscriptions, boosts)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Enhance seller_profiles with phone & Ohio Cottage Food acknowledgment
-- -----------------------------------------------------------------------------

alter table public.seller_profiles
  add column if not exists phone_number text,
  add column if not exists cottage_food_acknowledged boolean not null default false;

-- Dedicated PRIVATE table for sensitive seller verification details
-- (street address, ID proof path, address proof path) so public queries on
-- approved seller_profiles can never expose private verification documents.
create table if not exists public.seller_verification_submissions (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null unique references public.seller_profiles (id) on delete cascade,
  legal_full_name text not null,
  private_street_address text not null,
  zip_code text not null,
  id_proof_storage_path text,
  address_proof_storage_path text,
  cottage_food_acknowledged boolean not null default false,
  reviewer_notes text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create trigger trg_seller_verification_submissions_updated_at
  before update on public.seller_verification_submissions
  for each row execute function public.set_updated_at();

alter table public.seller_verification_submissions enable row level security;

create policy "Sellers can view their own private verification submission and admins can view all"
  on public.seller_verification_submissions
  for select
  to authenticated
  using (seller_id = auth.uid() or public.is_admin());

create policy "Sellers can submit their own private verification documents"
  on public.seller_verification_submissions
  for insert
  to authenticated
  with check (seller_id = auth.uid());

create policy "Sellers can update their own submission and admins can record review metadata"
  on public.seller_verification_submissions
  for update
  to authenticated
  using (seller_id = auth.uid() or public.is_admin())
  with check (seller_id = auth.uid() or public.is_admin());

-- -----------------------------------------------------------------------------
-- 2. Admin-Managed Featured Banners ("Cincinnati Weekend Deals" & Festive)
-- -----------------------------------------------------------------------------

create table if not exists public.featured_banners (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  eyebrow text not null,
  title text not null,
  subtitle text not null,
  target_category public.listing_category,
  accent_hex text not null default '#D9531E',
  priority integer not null default 10,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_featured_banners_updated_at
  before update on public.featured_banners
  for each row execute function public.set_updated_at();

alter table public.featured_banners enable row level security;

create policy "Anyone can view currently active featured banners"
  on public.featured_banners
  for select
  to anon, authenticated
  using (
    (is_active = true and starts_at <= now() and (ends_at is null or ends_at > now()))
    or public.is_admin()
  );

create policy "Only admins can manage featured banners"
  on public.featured_banners
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. Update marketplace_feed view to also surface phone_number for tap-to-call
-- -----------------------------------------------------------------------------

drop view if exists public.marketplace_feed;

create view public.marketplace_feed
with (security_invoker = true) as
select
  l.id,
  l.seller_id,
  l.category,
  l.title,
  l.description,
  l.price_cents,
  l.original_price_cents,
  l.price_label,
  l.deal_badge,
  l.neighborhood,
  l.fulfillment_types,
  l.available_from,
  l.available_until,
  l.image_urls,
  coalesce(nullif(l.whatsapp_override, ''), sp.whatsapp_number) as contact_whatsapp,
  coalesce(nullif(sp.phone_number, ''), sp.whatsapp_number) as contact_phone,
  l.is_festive_spotlight,
  l.status,
  l.views_count,
  l.whatsapp_clicks_count,
  l.order_requests_count,
  l.created_at,
  sp.business_name as seller_business_name,
  sp.tagline as seller_tagline,
  sp.neighborhood as seller_neighborhood,
  sp.verification_status as seller_verification_status,
  sp.verified_at as seller_verified_at,
  exists (
    select 1
    from public.listing_boosts lb
    where lb.listing_id = l.id
      and lb.status = 'active'
      and lb.starts_at <= now()
      and lb.ends_at > now()
  ) as is_boosted,
  coalesce((
    select max(lb.priority_weight)
    from public.listing_boosts lb
    where lb.listing_id = l.id
      and lb.status = 'active'
      and lb.starts_at <= now()
      and lb.ends_at > now()
  ), 0) as boost_priority,
  (
    select mp.tier_type
    from public.seller_subscriptions ss
    join public.monetization_plans mp on mp.id = ss.plan_id
    where ss.seller_id = l.seller_id
      and ss.status = 'active'
      and ss.starts_at <= now()
      and ss.ends_at > now()
    order by mp.priority_weight desc, ss.ends_at desc
    limit 1
  ) as active_seller_tier
from public.listings l
join public.seller_profiles sp on sp.id = l.seller_id
where l.status = 'published'
  and sp.verification_status = 'approved'
  and (l.available_until is null or l.available_until > now());

-- -----------------------------------------------------------------------------
-- 4. Automated Expiry Sweep Function (for pg_cron or Supabase Edge Function)
-- -----------------------------------------------------------------------------

create or replace function public.expire_ended_listings_and_boosts()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.listings
  set status = 'expired'
  where status = 'published'
    and available_until is not null
    and available_until <= now();

  update public.listing_boosts
  set status = 'expired'
  where status = 'active'
    and ends_at <= now();

  update public.seller_subscriptions
  set status = 'expired'
  where status = 'active'
    and ends_at <= now();
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. Supabase Storage Buckets & Storage RLS Policies
--    - listing-photos: public bucket for product/Mehendi/flyer images
--    - seller-verification-docs: private bucket for ID & local address proofs
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'listing-photos',
    'listing-photos',
    true,
    5242880, -- 5 MB
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'seller-verification-docs',
    'seller-verification-docs',
    false,
    10485760, -- 10 MB
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
on conflict (id) do nothing;

-- Public read access for listing photos
create policy "Public can view listing photos"
  on storage.objects
  for select
  to public
  using (bucket_id = 'listing-photos');

-- Verified sellers can upload/update/delete photos inside their own <user_id>/ folder
create policy "Verified sellers can upload their own listing photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'listing-photos'
    and public.is_verified_seller(auth.uid())
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Verified sellers can delete their own listing photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'listing-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- Private verification docs (ID + local Cincy address proof):
-- Only the uploading seller and Community Admins can view them
create policy "Sellers and admins can read private verification docs"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'seller-verification-docs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

create policy "Authenticated users can upload their own verification docs"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'seller-verification-docs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Sellers and admins can delete private verification docs"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'seller-verification-docs'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
