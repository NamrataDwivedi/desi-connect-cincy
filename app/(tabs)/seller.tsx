import React, { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { formatPriceCents } from '../../src/constants/plans';
import { useAuth } from '../../src/contexts/AuthContext';
import { useMarketplace } from '../../src/contexts/MarketplaceContext';
import { StatusBadge } from '../../src/components/StatusBadge';
import { EmptyState } from '../../src/components/EmptyState';

export default function SellerStudioScreen() {
  const router = useRouter();
  const { profile, sellerProfile, isAuthenticated, isVerifiedSeller } = useAuth();
  const { listings, subscriptions, plans, requestListingBoost } = useMarketplace();

  const myListings = useMemo(
    () => (profile ? listings.filter((l) => l.seller_id === profile.id) : []),
    [listings, profile]
  );

  const activeSubscription = useMemo(
    () =>
      subscriptions.find((s) => s.seller_id === profile?.id && s.status === 'active') ?? null,
    [profile?.id, subscriptions]
  );

  const boostPlan3d = useMemo(
    () => plans.find((p) => p.slug === 'boost-deal-3d') ?? plans.find((p) => p.tier_type === 'boost_addon'),
    [plans]
  );

  const totalViews = myListings.reduce((sum, l) => sum + l.views_count, 0);
  const totalWhatsApp = myListings.reduce((sum, l) => sum + l.whatsapp_clicks_count, 0);
  const totalOrders = myListings.reduce((sum, l) => sum + l.order_requests_count, 0);

  if (!isAuthenticated) {
    return (
      <View style={styles.centered}>
        <EmptyState
          icon="storefront-outline"
          title="Sell to the Greater Cincinnati Indian Community"
          subtitle="Apply as a Verified Seller for Festive Specials, Home Kitchens, Mehendi & Local Services, or Restaurant Offers."
          actionLabel="Seller Login / Apply"
          onAction={() => router.push('/(auth)/login')}
        />
      </View>
    );
  }

  // Customer who hasn't applied to become a seller yet
  if (!sellerProfile) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.heroCard}>
          <Ionicons name="shield-checkmark" size={34} color={Colors.secondary} />
          <Text style={styles.heroTitle}>Become a Verified Seller in Cincinnati</Text>
          <Text style={styles.heroSub}>
            Every storefront on Desi Connect Cincy is manually verified so families in Mason, West
            Chester, Blue Ash &amp; beyond can order with confidence.
          </Text>
          <View style={styles.stepList}>
            <Text style={styles.stepItem}>1. Submit your phone, business &amp; private Cincy address check</Text>
            <Text style={styles.stepItem}>2. Community admin reviews &amp; grants your Verified Seller badge</Text>
            <Text style={styles.stepItem}>3. Choose a Festive Pass ($35/10d) or Regular Plan ($19/mo) &amp; go live</Text>
          </View>
          <Pressable
            onPress={() => router.push('/seller/verify')}
            style={styles.primaryBtn}
            android_ripple={{ color: Colors.primaryDark }}
          >
            <Text style={styles.primaryBtnText}>Start Seller Verification Application</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  // Pending / Rejected / Unsubmitted Verification Gate
  if (!isVerifiedSeller) {
    const status = sellerProfile.verification_status;
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.statusCard}>
          <View style={styles.statusTopRow}>
            <Text style={styles.bizName}>{sellerProfile.business_name}</Text>
            <StatusBadge
              label={
                status === 'pending'
                  ? 'Pending Review'
                  : status === 'rejected'
                  ? 'Action Required'
                  : 'Unsubmitted'
              }
              variant={status === 'rejected' ? 'danger' : 'warning'}
              icon={status === 'rejected' ? 'alert-circle' : 'time-outline'}
            />
          </View>

          <Text style={styles.statusCopy}>
            {status === 'pending'
              ? 'Your verification application is in the Cincinnati Admin Approval Queue. You will be able to publish listings and activate Festive Pass or Monthly Plans as soon as it is approved.'
              : status === 'rejected'
              ? `Your verification needs an update before approval: ${
                  sellerProfile.rejection_reason || 'Please review your business & WhatsApp info.'
                }`
              : 'Complete your verification application to unlock your Verified Seller badge and publish listings.'}
          </Text>

          <View style={styles.infoBox}>
            <Text style={styles.infoLine}>Neighborhood: {sellerProfile.neighborhood}</Text>
            <Text style={styles.infoLine}>WhatsApp: {sellerProfile.whatsapp_number || 'Not provided'}</Text>
          </View>

          <Pressable
            onPress={() => router.push('/seller/verify')}
            style={styles.primaryBtn}
            android_ripple={{ color: Colors.primaryDark }}
          >
            <Text style={styles.primaryBtnText}>
              {status === 'pending' ? 'Update Application Details' : 'Complete Verification Form'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/seller/plans')}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>Preview Monetization Tiers &amp; Pricing</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  // Verified Seller Dashboard
  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Verified Storefront Header */}
      <View style={styles.verifiedHeader}>
        <View style={styles.verifiedTopRow}>
          <View style={styles.flexOne}>
            <Text style={styles.bizName}>{sellerProfile.business_name}</Text>
            <Text style={styles.bizArea}>
              {sellerProfile.neighborhood} • {sellerProfile.city}
            </Text>
          </View>
          <StatusBadge label="Verified Seller" variant="success" icon="checkmark-circle" />
        </View>

        <View style={styles.planBanner}>
          <View style={styles.flexOne}>
            <Text style={styles.planLabel}>ACTIVE MONETIZATION TIER</Text>
            <Text style={styles.planName}>
              {activeSubscription?.plan?.name || 'No Active Plan Yet'}
            </Text>
          </View>
          <Pressable onPress={() => router.push('/seller/plans')} style={styles.planBtn}>
            <Text style={styles.planBtnText}>Plans &amp; Boosts</Text>
          </Pressable>
        </View>
      </View>

      {/* Quick Analytics */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalViews}</Text>
          <Text style={styles.statLabel}>Views</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalWhatsApp}</Text>
          <Text style={styles.statLabel}>WhatsApp</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalOrders}</Text>
          <Text style={styles.statLabel}>Requests</Text>
        </View>
      </View>

      {/* Quick Action Buttons */}
      <View style={styles.ctaRow}>
        <Pressable
          onPress={() => router.push('/seller/create-listing')}
          style={[styles.primaryBtn, styles.flexOne]}
          android_ripple={{ color: Colors.primaryDark }}
        >
          <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>Post Listing</Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/seller/plans')}
          style={[styles.goldBtn, styles.flexOne]}
          android_ripple={{ color: Colors.gold }}
        >
          <Ionicons name="flash" size={18} color="#92400E" />
          <Text style={styles.goldBtnText}>Festive Pass / Boost</Text>
        </Pressable>
      </View>

      {/* Seller Listings */}
      <Text style={styles.sectionTitle}>My Active Listings ({myListings.length})</Text>

      {myListings.length === 0 ? (
        <EmptyState
          icon="megaphone-outline"
          title="No listings posted yet"
          subtitle="Publish your first festive offer, home kitchen menu, Mehendi slot, or restaurant deal."
          actionLabel="Create First Listing"
          onAction={() => router.push('/seller/create-listing')}
        />
      ) : (
        myListings.map((item) => (
          <View key={item.id} style={styles.listingRowCard}>
            <View style={styles.listingRowTop}>
              <Text style={styles.listingTitle} numberOfLines={2}>
                {item.title}
              </Text>
              {item.is_boosted ? (
                <StatusBadge label="Boosted" variant="gold" icon="flash" />
              ) : null}
            </View>
            <Text style={styles.listingMeta}>
              {item.price_label || formatPriceCents(item.price_cents)} • {item.views_count} views •{' '}
              {item.whatsapp_clicks_count} WhatsApp • {item.order_requests_count} requests
            </Text>

            <View style={styles.listingRowActions}>
              <Pressable
                onPress={() => router.push(`/listing/${item.id}`)}
                style={styles.smallOutlineBtn}
              >
                <Text style={styles.smallOutlineText}>View Public</Text>
              </Pressable>

              {!item.is_boosted && boostPlan3d ? (
                <Pressable
                  onPress={async () => {
                    const res = await requestListingBoost(item.id, boostPlan3d);
                    if (res.error) {
                      Alert.alert('Boost Error', res.error);
                    } else if (res.activatedInDemo) {
                      Alert.alert(
                        'Boost Activated (Preview)',
                        'Your listing now appears at the top of the Home & Category feeds with a Boosted Deal badge!'
                      );
                    } else {
                      Alert.alert(
                        'Boost Request Saved',
                        'Visit Plans & Boosts to complete payment and activate your 3-day visibility boost.'
                      );
                    }
                  }}
                  style={styles.smallBoostBtn}
                >
                  <Ionicons name="flash" size={14} color="#92400E" />
                  <Text style={styles.smallBoostText}>Boost ($9 / 3d)</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  flexOne: { flex: 1 },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    marginTop: Spacing.md,
  },
  heroSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginTop: 6,
  },
  stepList: {
    marginVertical: Spacing.lg,
    gap: 8,
    backgroundColor: Colors.surfaceAlt,
    padding: Spacing.md,
    borderRadius: Radii.md,
  },
  stepItem: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '600',
  },
  statusCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  statusTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statusCopy: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  infoBox: {
    backgroundColor: Colors.surfaceAlt,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginBottom: Spacing.lg,
    gap: 4,
  },
  infoLine: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
  },
  verifiedHeader: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.md,
    ...AndroidElevation.card,
  },
  verifiedTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  bizName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  bizArea: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  planBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    gap: Spacing.sm,
  },
  planLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  planName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
    marginTop: 2,
  },
  planBtn: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  planBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: 13,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.pill,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryBtn: {
    marginTop: Spacing.sm,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  goldBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.goldLight,
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingVertical: 13,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.pill,
  },
  goldBtnText: {
    color: '#92400E',
    fontWeight: '700',
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  listingRowCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  listingRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  listingTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  listingMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  listingRowActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.md,
  },
  smallOutlineBtn: {
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  smallOutlineText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  smallBoostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.goldLight,
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  smallBoostText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
});
