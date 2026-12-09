import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  ListingCategory,
  Profile,
  SellerProfile,
  SellerVerificationStatus,
  UserRole,
} from '../types/database';
import {
  DEMO_ADMIN_PROFILE,
  DEMO_CUSTOMER_PROFILE,
  DEMO_PENDING_SELLER_PROFILE,
  DEMO_SELLER_STOREFRONTS,
  DEMO_VERIFIED_SELLER_PROFILE,
} from '../data/mockData';

export type DemoPersona = 'customer' | 'verified_seller' | 'pending_seller' | 'admin';

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: Exclude<UserRole, 'admin'>;
  neighborhood: string;
  whatsappNumber: string;
  businessName?: string;
  primaryCategory?: ListingCategory;
}

export interface SellerVerificationSubmission {
  business_name: string;
  tagline: string;
  description: string;
  primary_category: ListingCategory;
  neighborhood: string;
  phone_number?: string;
  whatsapp_number: string;
  instagram_handle?: string;
  legal_full_name?: string;
  private_street_address?: string;
  zip_code?: string;
  verification_doc_url?: string;
  verification_notes?: string;
  cottage_food_acknowledged?: boolean;
}

interface AuthContextValue {
  session: Session | null;
  profile: Profile | null;
  sellerProfile: SellerProfile | null;
  isLoading: boolean;
  isDemoMode: boolean;
  isAuthenticated: boolean;
  isVerifiedSeller: boolean;
  isAdmin: boolean;
  pendingApplications: SellerProfile[];
  signIn: (email: string, password: string, expectedRole?: Exclude<UserRole, 'admin'>) => Promise<{ error?: string }>;
  signUp: (input: SignUpInput) => Promise<{ error?: string; needsEmailConfirm?: boolean }>;
  signOut: () => Promise<void>;
  switchDemoPersona: (persona: DemoPersona) => void;
  submitSellerVerification: (payload: SellerVerificationSubmission) => Promise<{ error?: string }>;
  reviewSellerApplication: (
    sellerId: string,
    status: Extract<SellerVerificationStatus, 'approved' | 'rejected'>,
    rejectionReason?: string
  ) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(
    isSupabaseConfigured ? null : DEMO_CUSTOMER_PROFILE
  );
  const [demoStorefronts, setDemoStorefronts] = useState<Record<string, SellerProfile>>(
    DEMO_SELLER_STOREFRONTS
  );
  const [remoteSellerProfile, setRemoteSellerProfile] = useState<SellerProfile | null>(null);
  const [remotePendingApps, setRemotePendingApps] = useState<SellerProfile[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

  const loadRemoteProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data: profData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    const typedProfile = (profData as Profile | null) ?? null;
    setProfile(typedProfile);

    if (typedProfile?.role === 'seller' || typedProfile?.role === 'admin') {
      const { data: sellerData } = await supabase
        .from('seller_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      setRemoteSellerProfile((sellerData as SellerProfile | null) ?? null);
    } else {
      setRemoteSellerProfile(null);
    }

    if (typedProfile?.role === 'admin') {
      const { data: pending } = await supabase
        .from('seller_profiles')
        .select('*')
        .in('verification_status', ['pending', 'rejected'])
        .order('updated_at', { ascending: false });
      setRemotePendingApps((pending as SellerProfile[] | null) ?? []);
    } else {
      setRemotePendingApps([]);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user?.id) {
        await loadRemoteProfile(data.session.user.id);
      }
      if (mounted) setIsLoading(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user?.id) {
        await loadRemoteProfile(nextSession.user.id);
      } else {
        setProfile(null);
        setRemoteSellerProfile(null);
        setRemotePendingApps([]);
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadRemoteProfile]);

  const sellerProfile = useMemo(() => {
    if (isSupabaseConfigured) return remoteSellerProfile;
    if (!profile) return null;
    return demoStorefronts[profile.id] ?? null;
  }, [demoStorefronts, profile, remoteSellerProfile]);

  const pendingApplications = useMemo(() => {
    if (isSupabaseConfigured) return remotePendingApps;
    return Object.values(demoStorefronts).filter(
      (s) => s.verification_status === 'pending' || s.verification_status === 'rejected'
    );
  }, [demoStorefronts, remotePendingApps]);

  const switchDemoPersona = useCallback((persona: DemoPersona) => {
    if (persona === 'customer') setProfile(DEMO_CUSTOMER_PROFILE);
    else if (persona === 'verified_seller') setProfile(DEMO_VERIFIED_SELLER_PROFILE);
    else if (persona === 'pending_seller') setProfile(DEMO_PENDING_SELLER_PROFILE);
    else if (persona === 'admin') setProfile(DEMO_ADMIN_PROFILE);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string, expectedRole?: Exclude<UserRole, 'admin'>) => {
      if (!supabase) {
        // Demo login shortcut when Supabase env vars are not configured yet
        if (expectedRole === 'seller') {
          setProfile(DEMO_VERIFIED_SELLER_PROFILE);
        } else {
          setProfile(DEMO_CUSTOMER_PROFILE);
        }
        return {};
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) return { error: error.message };
      if (data.user?.id) {
        await loadRemoteProfile(data.user.id);
      }
      return {};
    },
    [loadRemoteProfile]
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      if (!supabase) {
        const now = new Date().toISOString();
        const newId = `demo-user-${Date.now()}`;
        const createdProfile: Profile = {
          id: newId,
          role: input.role,
          full_name: input.fullName.trim(),
          phone: input.whatsappNumber.trim(),
          whatsapp_number: input.whatsappNumber.trim(),
          neighborhood: input.neighborhood,
          avatar_url: null,
          created_at: now,
          updated_at: now,
        };
        setProfile(createdProfile);

        if (input.role === 'seller') {
          setDemoStorefronts((prev) => ({
            ...prev,
            [newId]: {
              id: newId,
              business_name: input.businessName?.trim() || `${input.fullName}'s Cincy Store`,
              tagline: '',
              description: '',
              primary_category: input.primaryCategory ?? 'produce_home_kitchen',
              neighborhood: input.neighborhood,
              city: 'Cincinnati, OH',
              whatsapp_number: input.whatsappNumber.trim(),
              instagram_handle: null,
              website_url: null,
              verification_status: 'unsubmitted',
              verification_doc_url: null,
              verification_notes: null,
              rejection_reason: null,
              verified_at: null,
              verified_by: null,
              created_at: now,
              updated_at: now,
            },
          }));
        }
        return {};
      }

      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: {
            role: input.role,
            full_name: input.fullName.trim(),
            neighborhood: input.neighborhood,
            whatsapp_number: input.whatsappNumber.trim(),
            business_name: input.businessName?.trim() || undefined,
            primary_category: input.primaryCategory || undefined,
          },
        },
      });

      if (error) return { error: error.message };
      if (data.session?.user?.id) {
        await loadRemoteProfile(data.session.user.id);
        return {};
      }
      return { needsEmailConfirm: true };
    },
    [loadRemoteProfile]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
    setRemoteSellerProfile(null);
  }, []);

  const submitSellerVerification = useCallback(
    async (payload: SellerVerificationSubmission) => {
      if (!profile) return { error: 'Please sign in first.' };

      const now = new Date().toISOString();

      if (!supabase) {
        setProfile((prev) => (prev ? { ...prev, role: prev.role === 'admin' ? 'admin' : 'seller' } : prev));
        setDemoStorefronts((prev) => ({
          ...prev,
          [profile.id]: {
            id: profile.id,
            business_name: payload.business_name.trim(),
            tagline: payload.tagline.trim() || null,
            description: payload.description.trim() || null,
            primary_category: payload.primary_category,
            neighborhood: payload.neighborhood,
            city: 'Cincinnati, OH',
            phone_number: payload.phone_number?.trim() || payload.whatsapp_number.trim(),
            whatsapp_number: payload.whatsapp_number.trim(),
            instagram_handle: payload.instagram_handle?.trim() || null,
            website_url: null,
            verification_status: 'pending',
            verification_doc_url: payload.verification_doc_url?.trim() || null,
            verification_notes: payload.verification_notes?.trim() || null,
            cottage_food_acknowledged: Boolean(payload.cottage_food_acknowledged),
            rejection_reason: null,
            verified_at: null,
            verified_by: null,
            created_at: prev[profile.id]?.created_at ?? now,
            updated_at: now,
          },
        }));
        return {};
      }

      // Ensure user profile role is switched to seller if currently customer
      if (profile.role === 'customer') {
        const { error: roleErr } = await supabase
          .from('profiles')
          .update({ role: 'seller' })
          .eq('id', profile.id);
        if (roleErr) return { error: roleErr.message };
      }

      const { error } = await supabase.from('seller_profiles').upsert(
        {
          id: profile.id,
          business_name: payload.business_name.trim(),
          tagline: payload.tagline.trim() || null,
          description: payload.description.trim() || null,
          primary_category: payload.primary_category,
          neighborhood: payload.neighborhood,
          phone_number: payload.phone_number?.trim() || payload.whatsapp_number.trim(),
          whatsapp_number: payload.whatsapp_number.trim(),
          instagram_handle: payload.instagram_handle?.trim() || null,
          verification_doc_url: payload.verification_doc_url?.trim() || null,
          verification_notes: payload.verification_notes?.trim() || null,
          cottage_food_acknowledged: Boolean(payload.cottage_food_acknowledged),
          verification_status: 'pending',
        },
        { onConflict: 'id' }
      );

      if (error) return { error: error.message };

      // Store private street address & ID/address proof references in the Admin+Self-only table
      if (payload.private_street_address?.trim() || payload.legal_full_name?.trim()) {
        const { error: privErr } = await supabase
          .from('seller_verification_submissions')
          .upsert(
            {
              seller_id: profile.id,
              legal_full_name: payload.legal_full_name?.trim() || profile.full_name || payload.business_name.trim(),
              private_street_address: payload.private_street_address?.trim() || 'Provided offline',
              zip_code: payload.zip_code?.trim() || '45040',
              id_proof_storage_path: payload.verification_doc_url?.trim() || null,
              cottage_food_acknowledged: Boolean(payload.cottage_food_acknowledged),
            },
            { onConflict: 'seller_id' }
          );
        if (privErr) return { error: privErr.message };
      }

      await loadRemoteProfile(profile.id);
      return {};
    },
    [loadRemoteProfile, profile]
  );

  const reviewSellerApplication = useCallback(
    async (
      sellerId: string,
      status: Extract<SellerVerificationStatus, 'approved' | 'rejected'>,
      rejectionReason?: string
    ) => {
      if (profile?.role !== 'admin') {
        return { error: 'Admin permissions required to review seller verifications.' };
      }

      const now = new Date().toISOString();

      if (!supabase) {
        setDemoStorefronts((prev) => {
          const existing = prev[sellerId];
          if (!existing) return prev;
          return {
            ...prev,
            [sellerId]: {
              ...existing,
              verification_status: status,
              rejection_reason: status === 'rejected' ? rejectionReason?.trim() || 'Additional details needed.' : null,
              verified_at: status === 'approved' ? now : null,
              verified_by: status === 'approved' ? profile.id : null,
              updated_at: now,
            },
          };
        });
        return {};
      }

      const { error } = await supabase
        .from('seller_profiles')
        .update({
          verification_status: status,
          rejection_reason: status === 'rejected' ? rejectionReason?.trim() || 'Additional details needed.' : null,
        })
        .eq('id', sellerId);

      if (error) return { error: error.message };
      await loadRemoteProfile(profile.id);
      return {};
    },
    [loadRemoteProfile, profile]
  );

  const refreshProfile = useCallback(async () => {
    if (supabase && session?.user?.id) {
      await loadRemoteProfile(session.user.id);
    }
  }, [loadRemoteProfile, session?.user?.id]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      sellerProfile,
      isLoading,
      isDemoMode: !isSupabaseConfigured,
      isAuthenticated: Boolean(profile),
      isVerifiedSeller: sellerProfile?.verification_status === 'approved',
      isAdmin: profile?.role === 'admin',
      pendingApplications,
      signIn,
      signUp,
      signOut,
      switchDemoPersona,
      submitSellerVerification,
      reviewSellerApplication,
      refreshProfile,
    }),
    [
      isLoading,
      pendingApplications,
      profile,
      refreshProfile,
      reviewSellerApplication,
      sellerProfile,
      session,
      signIn,
      signOut,
      signUp,
      submitSellerVerification,
      switchDemoPersona,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
