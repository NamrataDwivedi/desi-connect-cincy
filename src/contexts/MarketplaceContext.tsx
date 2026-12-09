import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  FeaturedBanner,
  FulfillmentType,
  ListingCategory,
  MarketplaceListing,
  MonetizationPlan,
  OrderRequest,
  OrderRequestStatus,
  SellerSubscription,
} from '../types/database';
import { DEFAULT_MONETIZATION_PLANS } from '../constants/plans';
import {
  DEMO_BANNERS,
  DEMO_LISTINGS,
  DEMO_ORDER_REQUESTS,
  DEMO_SUBSCRIPTIONS,
} from '../data/mockData';
import { useAuth } from './AuthContext';

export interface CreateListingInput {
  category: ListingCategory;
  title: string;
  description: string;
  priceCents: number | null;
  originalPriceCents?: number | null;
  priceLabel: string;
  dealBadge?: string;
  neighborhood: string;
  fulfillmentTypes: FulfillmentType[];
  availableUntil?: string | null;
  whatsappOverride?: string;
  isFestiveSpotlight?: boolean;
}

export interface CreateOrderRequestInput {
  listing: MarketplaceListing;
  quantity: number;
  fulfillmentType: FulfillmentType;
  requestedDate?: string;
  customerName: string;
  customerPhone: string;
  notes?: string;
}

interface MarketplaceContextValue {
  listings: MarketplaceListing[];
  banners: FeaturedBanner[];
  plans: MonetizationPlan[];
  subscriptions: SellerSubscription[];
  orderRequests: OrderRequest[];
  savedListingIds: string[];
  isRefreshing: boolean;
  refreshMarketplace: () => Promise<void>;
  getListingById: (id: string) => MarketplaceListing | undefined;
  createListing: (input: CreateListingInput) => Promise<{ listing?: MarketplaceListing; error?: string }>;
  createOrderRequest: (
    input: CreateOrderRequestInput
  ) => Promise<{ orderRequest?: OrderRequest; error?: string }>;
  updateOrderRequestStatus: (
    requestId: string,
    status: OrderRequestStatus,
    sellerResponse?: string
  ) => Promise<{ error?: string }>;
  recordWhatsAppClick: (listingId: string, orderRequestId?: string) => Promise<void>;
  requestSubscription: (plan: MonetizationPlan) => Promise<{ error?: string; activatedInDemo?: boolean }>;
  requestListingBoost: (
    listingId: string,
    plan: MonetizationPlan
  ) => Promise<{ error?: string; activatedInDemo?: boolean }>;
  toggleSaveListing: (listingId: string) => Promise<void>;
}

const MarketplaceContext = createContext<MarketplaceContextValue | undefined>(undefined);

function sortMarketplaceFeed(items: MarketplaceListing[]): MarketplaceListing[] {
  return [...items].sort((a, b) => {
    if (a.is_boosted !== b.is_boosted) return a.is_boosted ? -1 : 1;
    if (a.boost_priority !== b.boost_priority) return b.boost_priority - a.boost_priority;
    if (a.is_festive_spotlight !== b.is_festive_spotlight) return a.is_festive_spotlight ? -1 : 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const { profile, sellerProfile, isVerifiedSeller } = useAuth();
  const [listings, setListings] = useState<MarketplaceListing[]>(
    isSupabaseConfigured ? [] : sortMarketplaceFeed(DEMO_LISTINGS)
  );
  const [banners, setBanners] = useState<FeaturedBanner[]>(DEMO_BANNERS);
  const [plans, setPlans] = useState<MonetizationPlan[]>(DEFAULT_MONETIZATION_PLANS);
  const [subscriptions, setSubscriptions] = useState<SellerSubscription[]>(
    isSupabaseConfigured ? [] : DEMO_SUBSCRIPTIONS
  );
  const [orderRequests, setOrderRequests] = useState<OrderRequest[]>(
    isSupabaseConfigured ? [] : DEMO_ORDER_REQUESTS
  );
  const [savedListingIds, setSavedListingIds] = useState<string[]>(
    isSupabaseConfigured ? [] : ['listing-001', 'listing-004']
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const refreshMarketplace = useCallback(async () => {
    if (!supabase) {
      setListings((prev) => sortMarketplaceFeed(prev));
      return;
    }

    setIsRefreshing(true);
    try {
      const [{ data: feedData }, { data: plansData }, { data: bannerData }] = await Promise.all([
        supabase.from('marketplace_feed').select('*'),
        supabase.from('monetization_plans').select('*').eq('is_active', true),
        supabase
          .from('featured_banners')
          .select('*')
          .eq('is_active', true)
          .order('priority', { ascending: false }),
      ]);

      if (feedData) {
        setListings(sortMarketplaceFeed(feedData as MarketplaceListing[]));
      }
      if (plansData && plansData.length > 0) {
        setPlans(plansData as MonetizationPlan[]);
      }
      if (bannerData && bannerData.length > 0) {
        setBanners(bannerData as FeaturedBanner[]);
      }

      if (profile?.id) {
        const [{ data: reqData }, { data: savedData }, { data: subData }] = await Promise.all([
          supabase
            .from('order_requests')
            .select(
              '*, listings(title, price_label), seller_profiles(business_name, whatsapp_number)'
            )
            .or(`customer_id.eq.${profile.id},seller_id.eq.${profile.id}`)
            .order('created_at', { ascending: false }),
          supabase.from('saved_listings').select('listing_id').eq('user_id', profile.id),
          supabase
            .from('seller_subscriptions')
            .select('*, plan:monetization_plans(*)')
            .eq('seller_id', profile.id)
            .order('created_at', { ascending: false }),
        ]);

        if (reqData) {
          const normalized = reqData.map((row: Record<string, unknown>) => {
            const listingRel = row.listings as { title?: string; price_label?: string | null } | null;
            const sellerRel = row.seller_profiles as
              | { business_name?: string; whatsapp_number?: string }
              | null;
            return {
              ...(row as unknown as OrderRequest),
              listing_title: listingRel?.title,
              listing_price_label: listingRel?.price_label ?? null,
              seller_business_name: sellerRel?.business_name,
              seller_whatsapp: sellerRel?.whatsapp_number,
            };
          });
          setOrderRequests(normalized);
        }

        if (savedData) {
          setSavedListingIds(savedData.map((r: { listing_id: string }) => r.listing_id));
        }

        if (subData) {
          setSubscriptions(subData as SellerSubscription[]);
        }
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    refreshMarketplace();
  }, [refreshMarketplace]);

  const getListingById = useCallback(
    (id: string) => listings.find((l) => l.id === id),
    [listings]
  );

  const createListing = useCallback(
    async (input: CreateListingInput) => {
      if (!profile || !sellerProfile || !isVerifiedSeller) {
        return { error: 'Only Verified Sellers can publish listings.' };
      }

      const now = new Date().toISOString();

      if (!supabase) {
        const activeSub = subscriptions.find(
          (s) => s.seller_id === sellerProfile.id && s.status === 'active'
        );
        const created: MarketplaceListing = {
          id: `listing-${Date.now()}`,
          seller_id: sellerProfile.id,
          category: input.category,
          title: input.title.trim(),
          description: input.description.trim(),
          price_cents: input.priceCents,
          original_price_cents: input.originalPriceCents ?? null,
          price_label: input.priceLabel.trim() || null,
          deal_badge: input.dealBadge?.trim() || null,
          neighborhood: input.neighborhood,
          fulfillment_types: input.fulfillmentTypes,
          available_from: now,
          available_until: input.availableUntil ?? null,
          image_urls: [],
          contact_whatsapp: input.whatsappOverride?.trim() || sellerProfile.whatsapp_number,
          contact_phone: sellerProfile.phone_number || sellerProfile.whatsapp_number,
          is_festive_spotlight: Boolean(input.isFestiveSpotlight),
          status: 'published',
          views_count: 1,
          whatsapp_clicks_count: 0,
          order_requests_count: 0,
          created_at: now,
          seller_business_name: sellerProfile.business_name,
          seller_tagline: sellerProfile.tagline,
          seller_neighborhood: sellerProfile.neighborhood,
          seller_verification_status: 'approved',
          seller_verified_at: sellerProfile.verified_at,
          is_boosted: false,
          boost_priority: 0,
          active_seller_tier: activeSub?.plan?.tier_type ?? null,
        };
        setListings((prev) => sortMarketplaceFeed([created, ...prev]));
        return { listing: created };
      }

      const { data, error } = await supabase
        .from('listings')
        .insert({
          seller_id: sellerProfile.id,
          category: input.category,
          title: input.title.trim(),
          description: input.description.trim(),
          price_cents: input.priceCents,
          original_price_cents: input.originalPriceCents ?? null,
          price_label: input.priceLabel.trim() || null,
          deal_badge: input.dealBadge?.trim() || null,
          neighborhood: input.neighborhood,
          fulfillment_types: input.fulfillmentTypes,
          available_until: input.availableUntil ?? null,
          whatsapp_override: input.whatsappOverride?.trim() || null,
          is_festive_spotlight: Boolean(input.isFestiveSpotlight),
          status: 'published',
        })
        .select('id')
        .single();

      if (error) return { error: error.message };
      await refreshMarketplace();
      const created = listings.find((l) => l.id === data?.id);
      return { listing: created };
    },
    [isVerifiedSeller, listings, profile, refreshMarketplace, sellerProfile, subscriptions]
  );

  const createOrderRequest = useCallback(
    async (input: CreateOrderRequestInput) => {
      if (!profile) {
        return { error: 'Please sign in to send a Direct Order Request.' };
      }

      const now = new Date().toISOString();

      if (!supabase) {
        const created: OrderRequest = {
          id: `req-${Date.now()}`,
          listing_id: input.listing.id,
          seller_id: input.listing.seller_id,
          customer_id: profile.id,
          quantity: input.quantity,
          fulfillment_type: input.fulfillmentType,
          requested_date: input.requestedDate?.trim() || null,
          customer_name: input.customerName.trim(),
          customer_phone: input.customerPhone.trim(),
          notes: input.notes?.trim() || null,
          status: 'pending',
          seller_response: null,
          whatsapp_handoff_used: false,
          created_at: now,
          updated_at: now,
          listing_title: input.listing.title,
          listing_price_label: input.listing.price_label,
          seller_business_name: input.listing.seller_business_name,
          seller_whatsapp: input.listing.contact_whatsapp,
        };
        setOrderRequests((prev) => [created, ...prev]);
        setListings((prev) =>
          prev.map((l) =>
            l.id === input.listing.id
              ? { ...l, order_requests_count: l.order_requests_count + 1 }
              : l
          )
        );
        return { orderRequest: created };
      }

      const { data, error } = await supabase
        .from('order_requests')
        .insert({
          listing_id: input.listing.id,
          seller_id: input.listing.seller_id,
          customer_id: profile.id,
          quantity: input.quantity,
          fulfillment_type: input.fulfillmentType,
          requested_date: input.requestedDate?.trim() || null,
          customer_name: input.customerName.trim(),
          customer_phone: input.customerPhone.trim(),
          notes: input.notes?.trim() || null,
        })
        .select('*')
        .single();

      if (error) return { error: error.message };
      await refreshMarketplace();
      return {
        orderRequest: {
          ...(data as OrderRequest),
          listing_title: input.listing.title,
          listing_price_label: input.listing.price_label,
          seller_business_name: input.listing.seller_business_name,
          seller_whatsapp: input.listing.contact_whatsapp,
        },
      };
    },
    [profile, refreshMarketplace]
  );

  const updateOrderRequestStatus = useCallback(
    async (requestId: string, status: OrderRequestStatus, sellerResponse?: string) => {
      const now = new Date().toISOString();

      if (!supabase) {
        setOrderRequests((prev) =>
          prev.map((req) =>
            req.id === requestId
              ? {
                  ...req,
                  status,
                  seller_response: sellerResponse !== undefined ? sellerResponse : req.seller_response,
                  updated_at: now,
                }
              : req
          )
        );
        return {};
      }

      const payload: Record<string, unknown> = { status };
      if (sellerResponse !== undefined) {
        payload.seller_response = sellerResponse.trim() || null;
      }

      const { error } = await supabase
        .from('order_requests')
        .update(payload)
        .eq('id', requestId);

      if (error) return { error: error.message };
      await refreshMarketplace();
      return {};
    },
    [refreshMarketplace]
  );

  const recordWhatsAppClick = useCallback(
    async (listingId: string, orderRequestId?: string) => {
      if (!supabase) {
        setListings((prev) =>
          prev.map((l) =>
            l.id === listingId
              ? { ...l, whatsapp_clicks_count: l.whatsapp_clicks_count + 1 }
              : l
          )
        );
        if (orderRequestId) {
          setOrderRequests((prev) =>
            prev.map((r) =>
              r.id === orderRequestId ? { ...r, whatsapp_handoff_used: true } : r
            )
          );
        }
        return;
      }

      await supabase.from('listing_events').insert({
        listing_id: listingId,
        actor_id: profile?.id ?? null,
        event_type: 'whatsapp_click',
        metadata: orderRequestId ? { order_request_id: orderRequestId } : {},
      });

      if (orderRequestId) {
        await supabase
          .from('order_requests')
          .update({ whatsapp_handoff_used: true })
          .eq('id', orderRequestId);
      }
    },
    [profile?.id]
  );

  const requestSubscription = useCallback(
    async (plan: MonetizationPlan) => {
      if (!sellerProfile || !isVerifiedSeller) {
        return { error: 'Your Seller account must be verified before activating a plan.' };
      }

      const startsAt = new Date();
      const endsAt = new Date(startsAt.getTime() + plan.duration_days * 24 * 60 * 60 * 1000);

      if (!supabase) {
        const sub: SellerSubscription = {
          id: `sub-${Date.now()}`,
          seller_id: sellerProfile.id,
          plan_id: plan.id,
          status: 'active',
          starts_at: startsAt.toISOString(),
          ends_at: endsAt.toISOString(),
          amount_paid_cents: plan.price_cents,
          payment_provider: 'demo_preview',
          payment_reference: `DEMO-${Date.now().toString().slice(-4)}`,
          notes: 'Activated instantly in Demo Mode',
          created_at: startsAt.toISOString(),
          plan,
        };
        setSubscriptions((prev) => [sub, ...prev]);
        setListings((prev) =>
          sortMarketplaceFeed(
            prev.map((l) =>
              l.seller_id === sellerProfile.id
                ? {
                    ...l,
                    active_seller_tier: plan.tier_type,
                    is_festive_spotlight:
                      plan.tier_type === 'festive_pass' ? true : l.is_festive_spotlight,
                  }
                : l
            )
          )
        );
        return { activatedInDemo: true };
      }

      const { error } = await supabase.from('seller_subscriptions').insert({
        seller_id: sellerProfile.id,
        plan_id: plan.id,
        status: 'pending_payment',
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        amount_paid_cents: plan.price_cents,
        payment_provider: 'manual_v1',
      });

      if (error) return { error: error.message };
      await refreshMarketplace();
      return {};
    },
    [isVerifiedSeller, refreshMarketplace, sellerProfile]
  );

  const requestListingBoost = useCallback(
    async (listingId: string, plan: MonetizationPlan) => {
      if (!sellerProfile || !isVerifiedSeller) {
        return { error: 'Verified Seller status is required to boost deals.' };
      }

      const startsAt = new Date();
      const endsAt = new Date(startsAt.getTime() + plan.duration_days * 24 * 60 * 60 * 1000);

      if (!supabase) {
        setListings((prev) =>
          sortMarketplaceFeed(
            prev.map((l) =>
              l.id === listingId
                ? { ...l, is_boosted: true, boost_priority: plan.priority_weight }
                : l
            )
          )
        );
        return { activatedInDemo: true };
      }

      const { error } = await supabase.from('listing_boosts').insert({
        listing_id: listingId,
        seller_id: sellerProfile.id,
        plan_id: plan.id,
        status: 'pending_payment',
        priority_weight: plan.priority_weight,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        amount_paid_cents: plan.price_cents,
      });

      if (error) return { error: error.message };
      await refreshMarketplace();
      return {};
    },
    [isVerifiedSeller, refreshMarketplace, sellerProfile]
  );

  const toggleSaveListing = useCallback(
    async (listingId: string) => {
      const alreadySaved = savedListingIds.includes(listingId);

      setSavedListingIds((prev) =>
        alreadySaved ? prev.filter((id) => id !== listingId) : [listingId, ...prev]
      );

      if (!supabase || !profile?.id) return;

      if (alreadySaved) {
        await supabase
          .from('saved_listings')
          .delete()
          .eq('user_id', profile.id)
          .eq('listing_id', listingId);
      } else {
        await supabase.from('saved_listings').insert({
          user_id: profile.id,
          listing_id: listingId,
        });
      }
    },
    [profile?.id, savedListingIds]
  );

  const value = useMemo<MarketplaceContextValue>(
    () => ({
      listings,
      banners,
      plans,
      subscriptions,
      orderRequests,
      savedListingIds,
      isRefreshing,
      refreshMarketplace,
      getListingById,
      createListing,
      createOrderRequest,
      updateOrderRequestStatus,
      recordWhatsAppClick,
      requestSubscription,
      requestListingBoost,
      toggleSaveListing,
    }),
    [
      banners,
      createListing,
      createOrderRequest,
      getListingById,
      isRefreshing,
      listings,
      orderRequests,
      plans,
      recordWhatsAppClick,
      refreshMarketplace,
      requestListingBoost,
      requestSubscription,
      savedListingIds,
      subscriptions,
      toggleSaveListing,
      updateOrderRequestStatus,
    ]
  );

  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>;
}

export function useMarketplace(): MarketplaceContextValue {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used within MarketplaceProvider');
  return ctx;
}
