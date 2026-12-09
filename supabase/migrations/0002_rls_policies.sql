-- =============================================================================
-- Desi Connect Cincy - Row Level Security (RLS) Policies
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.seller_profiles enable row level security;
alter table public.monetization_plans enable row level security;
alter table public.seller_subscriptions enable row level security;
alter table public.listings enable row level security;
alter table public.listing_boosts enable row level security;
alter table public.order_requests enable row level security;
alter table public.saved_listings enable row level security;
alter table public.listing_events enable row level security;

-- -----------------------------------------------------------------------------
-- 1. profiles
-- -----------------------------------------------------------------------------

create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- -----------------------------------------------------------------------------
-- 2. seller_profiles (Seller verification approval flow)
-- -----------------------------------------------------------------------------

create policy "Anyone can view approved verified sellers"
  on public.seller_profiles
  for select
  to anon, authenticated
  using (verification_status = 'approved');

create policy "Sellers can view their own seller profile"
  on public.seller_profiles
  for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "Authenticated users can submit their own seller application"
  on public.seller_profiles
  for insert
  to authenticated
  with check (id = auth.uid());

create policy "Sellers can update their own profile and admins can approve/reject"
  on public.seller_profiles
  for update
  to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. monetization_plans (Festive Pass, Monthly Seller Plan, Boosted Deals)
-- -----------------------------------------------------------------------------

create policy "Anyone can view active monetization plans"
  on public.monetization_plans
  for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

create policy "Only admins can manage monetization plans"
  on public.monetization_plans
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. seller_subscriptions
-- -----------------------------------------------------------------------------

create policy "Sellers can view their own subscriptions"
  on public.seller_subscriptions
  for select
  to authenticated
  using (seller_id = auth.uid() or public.is_admin());

create policy "Public can check active subscription tier for feed badges"
  on public.seller_subscriptions
  for select
  to anon, authenticated
  using (status = 'active' and starts_at <= now() and ends_at > now());

create policy "Verified sellers can request a new subscription (pending payment)"
  on public.seller_subscriptions
  for insert
  to authenticated
  with check (
    seller_id = auth.uid()
    and public.is_verified_seller(auth.uid())
    and status = 'pending_payment'
  );

create policy "Only admins can update or activate seller subscriptions"
  on public.seller_subscriptions
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. listings
-- -----------------------------------------------------------------------------

create policy "Anyone can view published listings from verified sellers"
  on public.listings
  for select
  to anon, authenticated
  using (
    status = 'published'
    and public.is_verified_seller(seller_id)
  );

create policy "Sellers can view all of their own listings"
  on public.listings
  for select
  to authenticated
  using (seller_id = auth.uid() or public.is_admin());

create policy "Only verified sellers can create listings"
  on public.listings
  for insert
  to authenticated
  with check (
    seller_id = auth.uid()
    and public.is_verified_seller(auth.uid())
  );

create policy "Verified sellers can update their own listings"
  on public.listings
  for update
  to authenticated
  using (
    (seller_id = auth.uid() and public.is_verified_seller(auth.uid()))
    or public.is_admin()
  )
  with check (
    (seller_id = auth.uid() and public.is_verified_seller(auth.uid()))
    or public.is_admin()
  );

create policy "Sellers can delete their own listings"
  on public.listings
  for delete
  to authenticated
  using (seller_id = auth.uid() or public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. listing_boosts (Visibility / Boosted Deals)
-- -----------------------------------------------------------------------------

create policy "Anyone can view active listing boosts"
  on public.listing_boosts
  for select
  to anon, authenticated
  using (status = 'active' and starts_at <= now() and ends_at > now());

create policy "Sellers can view their own listing boosts"
  on public.listing_boosts
  for select
  to authenticated
  using (seller_id = auth.uid() or public.is_admin());

create policy "Verified sellers can request a boost for their own listing"
  on public.listing_boosts
  for insert
  to authenticated
  with check (
    seller_id = auth.uid()
    and public.is_verified_seller(auth.uid())
    and status = 'pending_payment'
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.seller_id = auth.uid()
    )
  );

create policy "Only admins can activate or modify listing boosts"
  on public.listing_boosts
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. order_requests (Direct Order Request hybrid)
-- -----------------------------------------------------------------------------

create policy "Customers can view their own order requests"
  on public.order_requests
  for select
  to authenticated
  using (customer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());

create policy "Authenticated users can submit order requests on published listings"
  on public.order_requests
  for insert
  to authenticated
  with check (
    customer_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.seller_id = seller_id
        and l.status = 'published'
        and public.is_verified_seller(l.seller_id)
    )
  );

create policy "Customers can cancel pending requests or mark WhatsApp handoff"
  on public.order_requests
  for update
  to authenticated
  using (customer_id = auth.uid())
  with check (
    customer_id = auth.uid()
    and status in ('pending', 'cancelled')
  );

create policy "Sellers can respond to and update status of incoming order requests"
  on public.order_requests
  for update
  to authenticated
  using (seller_id = auth.uid() or public.is_admin())
  with check (
    (seller_id = auth.uid() and status in ('pending', 'accepted', 'completed', 'declined'))
    or public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 8. saved_listings
-- -----------------------------------------------------------------------------

create policy "Users can view their own saved listings"
  on public.saved_listings
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can save listings"
  on public.saved_listings
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can unsave listings"
  on public.saved_listings
  for delete
  to authenticated
  using (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 9. listing_events (Views, WhatsApp Clicks, Shares)
-- -----------------------------------------------------------------------------

create policy "Anyone can record engagement events on published listings"
  on public.listing_events
  for insert
  to anon, authenticated
  with check (
    (actor_id is null or actor_id = auth.uid())
    and exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.status = 'published'
    )
  );

create policy "Sellers can view engagement events for their own listings"
  on public.listing_events
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.listings l
      where l.id = listing_id
        and l.seller_id = auth.uid()
    )
  );
