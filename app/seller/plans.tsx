import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatPriceCents } from '../../src/constants/plans';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { useMarketplace } from '../../src/contexts/MarketplaceContext';
import { StatusBadge } from '../../src/components/StatusBadge';
import { ADMIN_WHATSAPP_NUMBER } from '../../src/lib/supabase';
import { buildMonetizationActivationMessage, openWhatsAppChat } from '../../src/lib/whatsapp';
import type { MonetizationPlan } from '../../src/types/database';

export default function SellerPlansScreen() {
  const { profile, sellerProfile, isVerifiedSeller } = useAuth();
  const { plans, listings, requestSubscription, requestListingBoost } = useMarketplace();

  const myListings = useMemo(
    () => (profile ? listings.filter((l) => l.seller_id === profile.id) : []),
    [listings, profile]
  );

  const [selectedBoostListingId, setSelectedBoostListingId] = useState<string>(
    myListings[0]?.id ?? ''
  );

  const subscriptionPlans = useMemo(
    () => plans.filter((p) => p.tier_type !== 'boost_addon'),
    [plans]
  );
  const boostPlans = useMemo(
    () => plans.filter((p) => p.tier_type === 'boost_addon'),
    [plans]
  );

  const handleSelectPlan = async (plan: MonetizationPlan) => {
    if (!isVerifiedSeller || !sellerProfile) {
      Alert.alert(
        'Verification Required',
        'Complete Seller Verification first so we can activate your plan on your verified storefront.'
      );
      return;
    }

    const priceDisplay = `${formatPriceCents(plan.price_cents)} / ${plan.duration_days} days`;
    const res = await requestSubscription(plan);

    if (res.error) {
      Alert.alert('Plan Request Failed', res.error);
      return;
    }

    if (res.activatedInDemo) {
      Alert.alert(
        `${plan.name} Activated (Preview)`,
        `Your storefront now has ${plan.name} active in preview mode!`
      );
      return;
    }

    Alert.alert(
      'Plan Request Logged',
      `We logged your ${plan.name} request (${priceDisplay}). Tap below to message our Cincy Admin on WhatsApp for instant Zelle / Stripe activation.`,
      [
        { text: 'Later', style: 'cancel' },
        {
          text: 'Activate via WhatsApp',
          onPress: () => {
            const msg = buildMonetizationActivationMessage({
              businessName: sellerProfile.business_name,
              planName: plan.name,
              priceDisplay,
            });
            openWhatsAppChat(ADMIN_WHATSAPP_NUMBER, msg);
          },
        },
      ]
    );
  };

  const handleBoostListing = async (plan: MonetizationPlan) => {
    if (!isVerifiedSeller || !sellerProfile) {
      Alert.alert('Verification Required', 'Only Verified Sellers can boost listings.');
      return;
    }
    const targetId = selectedBoostListingId || myListings[0]?.id;
    const targetListing = myListings.find((l) => l.id === targetId);
    if (!targetListing) {
      Alert.alert('No Listing Selected', 'Publish a listing first to apply a Visibility Boost.');
      return;
    }

    const priceDisplay = `${formatPriceCents(plan.price_cents)} / ${plan.duration_days} days`;
    const res = await requestListingBoost(targetListing.id, plan);
    if (res.error) {
      Alert.alert('Boost Failed', res.error);
      return;
    }
    if (res.activatedInDemo) {
      Alert.alert(
        'Boost Activated (Preview)',
        `"${targetListing.title}" is now pinned as a Boosted Deal at the top of the feed!`
      );
      return;
    }

    Alert.alert(
      'Boost Request Saved',
      'Complete payment with our Cincy Admin via WhatsApp to put your Boosted Deal live immediately.',
      [
        { text: 'Later', style: 'cancel' },
        {
          text: 'Pay & Activate via WhatsApp',
          onPress: () => {
            const msg = buildMonetizationActivationMessage({
              businessName: sellerProfile.business_name,
              planName: plan.name,
              priceDisplay,
              listingTitle: targetListing.title,
            });
            openWhatsAppChat(ADMIN_WHATSAPP_NUMBER, msg);
          },
        },
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.pageTitle}>Grow Your Cincinnati Community Reach</Text>
      <Text style={styles.pageSub}>
        Flexible v1 monetization built for both seasonal festival home-bakers and year-round local
        businesses.
      </Text>

      {/* Tier Group 1 & 2: Short-Term Festive Pass vs Regular Monthly Seller Plan */}
      <Text style={styles.sectionHeader}>Seller Storefront Plans</Text>
      {subscriptionPlans.map((plan) => {
        const isFestive = plan.tier_type === 'festive_pass';
        return (
          <View
            key={plan.id}
            style={[styles.planCard, isFestive && styles.festivePlanCard]}
          >
            <View style={styles.planTopRow}>
              <StatusBadge
                label={isFestive ? 'Peak Seasonal Rate' : 'Best Everyday Value'}
                variant={isFestive ? 'gold' : 'info'}
                icon={isFestive ? 'sparkles' : 'calendar-outline'}
              />
              <Text style={styles.durationText}>{plan.duration_days} days</Text>
            </View>

            <Text style={styles.planTitle}>{plan.name}</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceBig}>{formatPriceCents(plan.price_cents)}</Text>
              <Text style={styles.priceUnit}>
                / {plan.duration_days === 30 ? 'month' : `${plan.duration_days}-day pass`}
              </Text>
            </View>
            <Text style={styles.planDesc}>{plan.description}</Text>

            <View style={styles.featuresList}>
              {plan.features.map((feat) => (
                <View key={feat} style={styles.featureRow}>
                  <Ionicons name="checkmark-circle" size={16} color={Colors.secondary} />
                  <Text style={styles.featureText}>{feat}</Text>
                </View>
              ))}
            </View>

            <Pressable
              onPress={() => handleSelectPlan(plan)}
              android_ripple={{ color: Colors.primaryDark }}
              style={[styles.ctaBtn, isFestive ? styles.ctaFestive : styles.ctaMonthly]}
            >
              <Text style={styles.ctaBtnText}>
                {isFestive ? 'Request Festive Pass' : 'Request Monthly Seller Plan'}
              </Text>
            </Pressable>
          </View>
        );
      })}

      {/* Tier Group 3: Visibility / Boosted Deals */}
      <Text style={styles.sectionHeader}>Visibility &amp; Boosted Deals (Per Listing Add-On)</Text>
      <Text style={styles.sectionNote}>
        Pin any listing to the top of the Home &amp; Category feeds with a highlighted Boosted Deal
        badge.
      </Text>

      {myListings.length > 0 ? (
        <View style={styles.listingPickerBox}>
          <Text style={styles.pickerLabel}>Select Listing to Boost:</Text>
          {myListings.map((item) => {
            const active = (selectedBoostListingId || myListings[0]?.id) === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSelectedBoostListingId(item.id)}
                style={[styles.pickerRow, active && styles.pickerRowActive]}
              >
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={active ? Colors.primary : Colors.textMuted}
                />
                <Text style={styles.pickerText} numberOfLines={1}>
                  {item.title}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {boostPlans.map((plan) => (
        <View key={plan.id} style={styles.boostCard}>
          <View style={styles.planTopRow}>
            <StatusBadge label="Boosted Deal Add-On" variant="gold" icon="flash" />
            <Text style={styles.priceBoost}>
              {formatPriceCents(plan.price_cents)} / {plan.duration_days}d
            </Text>
          </View>
          <Text style={styles.boostTitle}>{plan.name}</Text>
          <Text style={styles.planDesc}>{plan.description}</Text>

          <Pressable
            onPress={() => handleBoostListing(plan)}
            android_ripple={{ color: Colors.gold }}
            style={styles.boostBtn}
          >
            <Ionicons name="flash" size={16} color="#92400E" />
            <Text style={styles.boostBtnText}>Boost Selected Listing</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.text,
  },
  pageSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginTop: 4,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  sectionNote: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  planCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  festivePlanCard: {
    borderColor: '#F59E0B',
    backgroundColor: '#FFFDF7',
  },
  planTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  durationText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  planTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginVertical: 6,
  },
  priceBig: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  priceUnit: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  planDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginBottom: Spacing.md,
  },
  featuresList: {
    gap: 8,
    marginBottom: Spacing.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
    lineHeight: 18,
  },
  ctaBtn: {
    borderRadius: Radii.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ctaFestive: {
    backgroundColor: Colors.primary,
  },
  ctaMonthly: {
    backgroundColor: Colors.secondary,
  },
  ctaBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  listingPickerBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing.md,
    gap: 8,
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceAlt,
  },
  pickerRowActive: {
    backgroundColor: Colors.primaryLight,
  },
  pickerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  boostCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
    ...AndroidElevation.card,
  },
  priceBoost: {
    fontSize: 16,
    fontWeight: '800',
    color: '#92400E',
  },
  boostTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  boostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.goldLight,
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: Radii.pill,
    paddingVertical: 12,
  },
  boostBtnText: {
    color: '#92400E',
    fontWeight: '800',
    fontSize: 14,
  },
});
