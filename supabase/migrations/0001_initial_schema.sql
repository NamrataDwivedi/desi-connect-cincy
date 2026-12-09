-- =============================================================================
-- Desi Connect Cincy - Initial Supabase Schema
-- Android-first Cincinnati Indian Community Marketplace (v1)
-- Model: Advertise + Direct Order Request / WhatsApp Handoff Hybrid
-- =============================================================================

-- Enable required extensions
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Custom Enums
-- -----------------------------------------------------------------------------

create type public.user_role as enum ('customer', 'seller', 'admin');

create type public.seller_verification_status as enum (
  'unsubmitted',
  'pending',
  'approved',
  'rejected',
  'suspended'
);

create type public.listing_category as enum (
  'festive_specials',
  'produce_home_kitchen',
  'local_services',
  'restaurant_offers'
);

create type public.listing_status as enum (
  'draft',
  'published',
  'paused',
  'expired',
  'archived'
);

create type public.fulfillment_type as enum (
  'pickup',
  'local_delivery',
  'dine_in',
  'in_person_service'
);

create type public.order_request_status as enum (
  'pending',
  'accepted',
  'completed',
  'declined',
  'cancelled'
);

create type public.monetization_tier_type as enum (
  'festive_pass',
  'monthly_seller',
  'boost_addon'
);

create type public.subscription_status as enum (
  'pending_payment',
  'active',
  'expired',
  'cancelled'
);

create type public.boost_status as enum (
  'pending_payment',
  'active',
  'expired',
  'cancelled'
);

create type public.listing_event_type as enum (
  'view',
  'whatsapp_click',
  'order_request',
  'share'
);

-- -----------------------------------------------------------------------------
-- 2. Core Tables
-- -----------------------------------------------------------------------------

-- Public user profile synced 1:1 with auth.users
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'customer',
  full_name text not null default '',
  phone text,
  whatsapp_number text,
  neighborhood text not null default 'Mason',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Seller verification & business storefront profile (1:1 with profiles for sellers)
create table public.seller_profiles (
  id uuid primary key references public.profiles (id) on delete cascade,
  business_name text not null,
  tagline text,
  description text,
  primary_category public.listing_category not null default 'produce_home_kitchen',
  neighborhood text not null default 'Mason',
  city text not null default 'Cincinnati, OH',
  whatsapp_number text not null,
  instagram_handle text,
  website_url text,
  verification_status public.seller_verification_status not null default 'pending',
  verification_doc_url text,
  verification_notes text,
  rejection_reason text,
  verified_at timestamptz,
  verified_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Monetization catalog:
--   1. Short-term Festive Pass (higher seasonal rate)
--   2. Regular Monthly Seller Plan
--   3. Visibility / Boosted Deals (per-listing add-on)
create table public.monetization_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tier_type public.monetization_tier_type not null,
  description text not null,
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'USD',
  duration_days integer not null check (duration_days > 0),
  max_active_listings integer,
  priority_weight integer not null default 0,
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Seller subscriptions to Festive Pass or Monthly Seller Plan
create table public.seller_subscriptions (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_profiles (id) on delete cascade,
  plan_id uuid not null references public.monetization_plans (id) on delete restrict,
  status public.subscription_status not null default 'pending_payment',
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  amount_paid_cents integer not null check (amount_paid_cents >= 0),
  payment_provider text not null default 'manual_v1',
  payment_reference text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seller_subscriptions_valid_window check (ends_at > starts_at)
);

-- Marketplace listings (Advertise + Direct Order Request / WhatsApp handoff)
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_profiles (id) on delete cascade,
  category public.listing_category not null,
  title text not null,
  description text not null,
  price_cents integer check (price_cents is null or price_cents >= 0),
  original_price_cents integer check (original_price_cents is null or original_price_cents >= 0),
  price_label text, -- e.g. "$18 / box", "Starting at $45", "20% Off Lunch Buffet"
  deal_badge text,  -- e.g. "Diwali Pre-Order", "Weekend Special", "Home Made"
  neighborhood text not null default 'Mason',
  fulfillment_types public.fulfillment_type[] not null default array['pickup']::public.fulfillment_type[],
  available_from timestamptz,
  available_until timestamptz,
  image_urls text[] not null default array[]::text[],
  whatsapp_override text,
  is_festive_spotlight boolean not null default false,
  status public.listing_status not null default 'published',
  views_count integer not null default 0,
  whatsapp_clicks_count integer not null default 0,
  order_requests_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Visibility / Boosted Deals add-ons attached to individual listings
create table public.listing_boosts (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  seller_id uuid not null references public.seller_profiles (id) on delete cascade,
  plan_id uuid not null references public.monetization_plans (id) on delete restrict,
  status public.boost_status not null default 'pending_payment',
  priority_weight integer not null default 100,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  amount_paid_cents integer not null check (amount_paid_cents >= 0),
  payment_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint listing_boosts_valid_window check (ends_at > starts_at)
);

-- Direct Order Requests (in-app structured request + optional WhatsApp handoff)
create table public.order_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  seller_id uuid not null references public.seller_profiles (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  fulfillment_type public.fulfillment_type not null default 'pickup',
  requested_date text,
  customer_name text not null,
  customer_phone text not null,
  notes text,
  status public.order_request_status not null default 'pending',
  seller_response text,
  whatsapp_handoff_used boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Customer saved/bookmarked listings
create table public.saved_listings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- Lightweight listing analytics & WhatsApp handoff engagement log
create table public.listing_events (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type public.listing_event_type not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Indexes
-- -----------------------------------------------------------------------------

create index idx_profiles_role on public.profiles (role);
create index idx_seller_profiles_status on public.seller_profiles (verification_status);
create index idx_seller_profiles_category on public.seller_profiles (primary_category);
create index idx_seller_profiles_neighborhood on public.seller_profiles (neighborhood);

create index idx_listings_seller_id on public.listings (seller_id);
create index idx_listings_category_status on public.listings (category, status);
create index idx_listings_neighborhood on public.listings (neighborhood);
create index idx_listings_created_at on public.listings (created_at desc);

create index idx_seller_subscriptions_seller_active
  on public.seller_subscriptions (seller_id, status, ends_at desc);

create index idx_listing_boosts_active
  on public.listing_boosts (listing_id, status, ends_at desc);

create index idx_order_requests_customer on public.order_requests (customer_id, created_at desc);
create index idx_order_requests_seller on public.order_requests (seller_id, status, created_at desc);
create index idx_order_requests_listing on public.order_requests (listing_id);

create index idx_listing_events_listing on public.listing_events (listing_id, event_type, created_at desc);

-- -----------------------------------------------------------------------------
-- 4. Functions & Triggers
-- -----------------------------------------------------------------------------

-- Keep updated_at current
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger trg_seller_profiles_updated_at
  before update on public.seller_profiles
  for each row execute function public.set_updated_at();

create trigger trg_monetization_plans_updated_at
  before update on public.monetization_plans
  for each row execute function public.set_updated_at();

create trigger trg_seller_subscriptions_updated_at
  before update on public.seller_subscriptions
  for each row execute function public.set_updated_at();

create trigger trg_listings_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

create trigger trg_listing_boosts_updated_at
  before update on public.listing_boosts
  for each row execute function public.set_updated_at();

create trigger trg_order_requests_updated_at
  before update on public.order_requests
  for each row execute function public.set_updated_at();

-- Helper functions for RLS (SECURITY DEFINER to avoid recursive RLS queries)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.is_verified_seller(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.seller_profiles
    where id = p_user_id
      and verification_status = 'approved'
  );
$$;

create or replace function public.has_active_seller_plan(p_seller_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.seller_subscriptions
    where seller_id = p_seller_id
      and status = 'active'
      and starts_at <= now()
      and ends_at > now()
  );
$$;

-- Guard non-admins from self-escalating profile role
create or replace function public.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    -- Allow customer <-> seller transition only; never allow self-escalation to admin
    if not public.is_admin() and new.role = 'admin' then
      raise exception 'Only administrators can assign admin role.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_guard_profile_role_change
  before update on public.profiles
  for each row execute function public.guard_profile_role_change();

-- Guard non-admins from self-approving seller verification status
create or replace function public.guard_seller_verification_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then
      -- New seller applications always start as pending (or unsubmitted)
      if new.verification_status not in ('unsubmitted', 'pending') then
        new.verification_status := 'pending';
      end if;
      new.verified_at := null;
      new.verified_by := null;
      new.rejection_reason := null;
    elsif tg_op = 'UPDATE' then
      -- Sellers can resubmit a rejected/unsubmitted profile back to pending,
      -- but cannot self-approve or tamper with approval metadata.
      if new.verification_status is distinct from old.verification_status then
        if not (old.verification_status in ('unsubmitted', 'rejected') and new.verification_status = 'pending') then
          raise exception 'Only administrators can approve, reject, or suspend sellers.';
        end if;
      end if;
      new.verified_at := old.verified_at;
      new.verified_by := old.verified_by;
      if new.verification_status = 'pending' and old.verification_status = 'rejected' then
        new.rejection_reason := null;
      else
        new.rejection_reason := old.rejection_reason;
      end if;
    end if;
  else
    -- Admin approval stamping
    if new.verification_status = 'approved' and (tg_op = 'INSERT' or old.verification_status is distinct from 'approved') then
      new.verified_at := coalesce(new.verified_at, now());
      new.verified_by := coalesce(new.verified_by, auth.uid());
      new.rejection_reason := null;
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_guard_seller_verification_fields
  before insert or update on public.seller_profiles
  for each row execute function public.guard_seller_verification_fields();

-- Auto-create profile row (and pending seller profile if role='seller') on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role_text text;
  v_role public.user_role;
  v_full_name text;
  v_neighborhood text;
  v_whatsapp text;
  v_business_name text;
  v_category_text text;
  v_category public.listing_category;
begin
  v_role_text := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
  -- Never allow self-registration as admin via client metadata
  if v_role_text = 'seller' then
    v_role := 'seller';
  else
    v_role := 'customer';
  end if;

  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
  v_neighborhood := coalesce(nullif(trim(new.raw_user_meta_data ->> 'neighborhood'), ''), 'Mason');
  v_whatsapp := nullif(trim(new.raw_user_meta_data ->> 'whatsapp_number'), '');

  insert into public.profiles (id, role, full_name, whatsapp_number, neighborhood)
  values (new.id, v_role, v_full_name, v_whatsapp, v_neighborhood)
  on conflict (id) do nothing;

  if v_role = 'seller' then
    v_business_name := coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'business_name'), ''),
      v_full_name || '''s Kitchen & Services'
    );
    v_category_text := coalesce(new.raw_user_meta_data ->> 'primary_category', 'produce_home_kitchen');
    v_category := case v_category_text
      when 'festive_specials' then 'festive_specials'::public.listing_category
      when 'produce_home_kitchen' then 'produce_home_kitchen'::public.listing_category
      when 'local_services' then 'local_services'::public.listing_category
      when 'restaurant_offers' then 'restaurant_offers'::public.listing_category
      else 'produce_home_kitchen'::public.listing_category
    end;

    insert into public.seller_profiles (
      id,
      business_name,
      primary_category,
      neighborhood,
      whatsapp_number,
      verification_status
    )
    values (
      new.id,
      v_business_name,
      v_category,
      v_neighborhood,
      coalesce(v_whatsapp, ''),
      'unsubmitted'
    )
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Increment listing counters when order requests or listing events are recorded
create or replace function public.increment_order_request_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.listings
  set order_requests_count = order_requests_count + 1
  where id = new.listing_id;
  return new;
end;
$$;

create trigger trg_order_request_increment_counter
  after insert on public.order_requests
  for each row execute function public.increment_order_request_count();

create or replace function public.increment_listing_event_counter()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.event_type = 'view' then
    update public.listings set views_count = views_count + 1 where id = new.listing_id;
  elsif new.event_type = 'whatsapp_click' then
    update public.listings set whatsapp_clicks_count = whatsapp_clicks_count + 1 where id = new.listing_id;
  end if;
  return new;
end;
$$;

create trigger trg_listing_event_increment_counter
  after insert on public.listing_events
  for each row execute function public.increment_listing_event_counter();

-- -----------------------------------------------------------------------------
-- 5. Marketplace Feed View (Boosted & Festive Pass Priority Ranking)
-- -----------------------------------------------------------------------------

create or replace view public.marketplace_feed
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
