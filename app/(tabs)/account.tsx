import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { useAuth, type DemoPersona } from '../../src/contexts/AuthContext';
import { useMarketplace } from '../../src/contexts/MarketplaceContext';
import { StatusBadge } from '../../src/components/StatusBadge';
import { EmptyState } from '../../src/components/EmptyState';

export default function AccountScreen() {
  const router = useRouter();
  const {
    profile,
    sellerProfile,
    isAuthenticated,
    isAdmin,
    isDemoMode,
    pendingApplications,
    switchDemoPersona,
    signOut,
  } = useAuth();
  const { listings, savedListingIds } = useMarketplace();

  const savedListings = useMemo(
    () => listings.filter((l) => savedListingIds.includes(l.id)),
    [listings, savedListingIds]
  );

  const personas: { id: DemoPersona; label: string; desc: string }[] = [
    { id: 'customer', label: 'Customer', desc: 'Priya Sharma (Mason)' },
    { id: 'verified_seller', label: 'Verified Seller', desc: "Ananya's Mithai Kitchen" },
    { id: 'pending_seller', label: 'Pending Seller', desc: 'Henna by Meera (Approval flow)' },
    { id: 'admin', label: 'Admin Reviewer', desc: 'Approve/Reject sellers' },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {!isAuthenticated || !profile ? (
        <EmptyState
          icon="person-circle-outline"
          title="Welcome to Desi Connect Cincy"
          subtitle="Sign in as a Customer or Verified Seller to save deals, send direct order requests, or list your business."
          actionLabel="Sign In / Register"
          onAction={() => router.push('/(auth)/login')}
        />
      ) : (
        <>
          {/* Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(profile.full_name || 'D').slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.name}>{profile.full_name}</Text>
              <Text style={styles.subText}>
                {profile.neighborhood} • {profile.whatsapp_number || 'No WhatsApp saved'}
              </Text>
              <View style={styles.badgesRow}>
                <StatusBadge
                  label={
                    profile.role === 'admin'
                      ? 'Community Admin'
                      : profile.role === 'seller'
                      ? 'Seller Account'
                      : 'Customer'
                  }
                  variant={profile.role === 'admin' ? 'info' : 'primary'}
                />
                {sellerProfile?.verification_status === 'approved' ? (
                  <StatusBadge label="Verified Seller" variant="success" icon="checkmark-circle" />
                ) : null}
              </View>
            </View>
          </View>

          {/* Admin Approval Queue Link */}
          {isAdmin ? (
            <Pressable
              onPress={() => router.push('/admin/approvals')}
              style={styles.adminBanner}
              android_ripple={{ color: Colors.infoBg }}
            >
              <Ionicons name="shield-checkmark" size={24} color={Colors.info} />
              <View style={styles.flexOne}>
                <Text style={styles.adminTitle}>Seller Verification Approval Queue</Text>
                <Text style={styles.adminSub}>
                  {pendingApplications.length} application(s) awaiting review
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.info} />
            </Pressable>
          ) : null}

          {/* Quick Actions */}
          <View style={styles.menuCard}>
            <Pressable
              onPress={() => router.push('/(tabs)/seller')}
              style={styles.menuRow}
            >
              <Ionicons name="storefront-outline" size={20} color={Colors.primary} />
              <Text style={styles.menuText}>Seller Studio &amp; Verification Status</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </Pressable>

            <Pressable
              onPress={() => router.push('/seller/plans')}
              style={styles.menuRow}
            >
              <Ionicons name="sparkles-outline" size={20} color={Colors.gold} />
              <Text style={styles.menuText}>Festive Pass, Monthly Plan &amp; Boosted Deals</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </Pressable>

            <Pressable
              onPress={async () => {
                await signOut();
                router.push('/(auth)/login');
              }}
              style={[styles.menuRow, styles.menuRowLast]}
            >
              <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
              <Text style={[styles.menuText, { color: Colors.danger }]}>Sign Out</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </Pressable>
          </View>

          {/* Saved Listings */}
          <Text style={styles.sectionTitle}>Saved Deals ({savedListings.length})</Text>
          {savedListings.length === 0 ? (
            <Text style={styles.emptySaved}>
              Tap the heart icon on any listing to bookmark it here for later.
            </Text>
          ) : (
            savedListings.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.push(`/listing/${item.id}`)}
                style={styles.savedRow}
              >
                <View style={styles.flexOne}>
                  <Text style={styles.savedTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.savedSub}>
                    {item.seller_business_name} • {item.neighborhood}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
              </Pressable>
            ))
          )}
        </>
      )}

      {/* Demo Mode Role Switcher */}
      {isDemoMode ? (
        <View style={styles.demoBox}>
          <Text style={styles.demoHeader}>Local Preview Persona Switcher</Text>
          <Text style={styles.demoCopy}>
            Connect your Supabase project in .env to enable live auth &amp; PostgreSQL RLS. Until
            then, switch personas here to test every flow:
          </Text>
          <View style={styles.personaList}>
            {personas.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => switchDemoPersona(p.id)}
                style={styles.personaBtn}
              >
                <Text style={styles.personaLabel}>{p.label}</Text>
                <Text style={styles.personaDesc}>{p.desc}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  flexOne: { flex: 1 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.md,
    ...AndroidElevation.card,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  subText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.infoBg,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  adminTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.info,
  },
  adminSub: {
    fontSize: 12,
    color: '#075985',
    marginTop: 2,
  },
  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.xl,
    ...AndroidElevation.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  menuRowLast: {
    borderBottomWidth: 0,
  },
  menuText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  emptySaved: {
    fontSize: 13,
    color: Colors.textMuted,
    marginBottom: Spacing.lg,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.sm,
  },
  savedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  savedSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  demoBox: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.goldLight,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  demoHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: '#92400E',
  },
  demoCopy: {
    fontSize: 12,
    color: '#78350F',
    lineHeight: 17,
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  personaList: {
    gap: 8,
  },
  personaBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  personaLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  personaDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
});
