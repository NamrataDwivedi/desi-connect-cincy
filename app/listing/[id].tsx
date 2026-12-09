import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_MAP, FULFILLMENT_LABELS } from '../../src/constants/categories';
import { formatPriceCents } from '../../src/constants/plans';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { useMarketplace } from '../../src/contexts/MarketplaceContext';
import { StatusBadge } from '../../src/components/StatusBadge';
import { EmptyState } from '../../src/components/EmptyState';
import { buildListingInquiryMessage, openPhoneCall, openWhatsAppChat } from '../../src/lib/whatsapp';
import type { FulfillmentType, ListingCategory, OrderRequest } from '../../src/types/database';

const CATEGORY_CTA_COPY: Record<
  ListingCategory,
  { heading: string; button: string; subtitle: string }
> = {
  festive_specials: {
    heading: 'Send a Direct Pre-Order Request',
    button: 'Send Direct Order Request',
    subtitle:
      'Reserve your festive quantity & pickup slot directly with the seller — then optionally follow up on WhatsApp with your request reference.',
  },
  produce_home_kitchen: {
    heading: 'Send a Direct Order Request',
    button: 'Send Direct Order Request',
    subtitle:
      'Log your quantity, pickup/delivery preference & dietary notes directly with the verified home kitchen.',
  },
  local_services: {
    heading: 'Request a Service Booking',
    button: 'Send Booking Request',
    subtitle:
      'Share your event date, group size & location in Cincinnati — then confirm details on WhatsApp or phone.',
  },
  restaurant_offers: {
    heading: 'Claim Offer / Pre-Order Request',
    button: 'Claim Community Offer',
    subtitle:
      'Lock in this Desi Connect Cincy offer for pickup or dine-in and show your reference ID at the restaurant.',
  },
};

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile, isAuthenticated } = useAuth();
  const {
    getListingById,
    savedListingIds,
    toggleSaveListing,
    createOrderRequest,
    recordWhatsAppClick,
  } = useMarketplace();

  const listing = useMemo(() => (id ? getListingById(id) : undefined), [getListingById, id]);

  const [quantity, setQuantity] = useState(1);
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>(
    listing?.fulfillment_types[0] ?? 'pickup'
  );
  const [requestedDate, setRequestedDate] = useState('');
  const [customerName, setCustomerName] = useState(profile?.full_name ?? '');
  const [customerPhone, setCustomerPhone] = useState(
    profile?.whatsapp_number ?? profile?.phone ?? ''
  );
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<OrderRequest | null>(null);

  if (!listing) {
    return (
      <View style={styles.centered}>
        <EmptyState
          icon="alert-circle-outline"
          title="Listing not found"
          subtitle="This offer may have expired or been removed by the seller."
          actionLabel="Back to Explore"
          onAction={() => router.replace('/(tabs)')}
        />
      </View>
    );
  }

  const categoryMeta = CATEGORY_MAP[listing.category];
  const isSaved = savedListingIds.includes(listing.id);
  const displayPrice = listing.price_label || formatPriceCents(listing.price_cents);

  const handleDirectWhatsApp = async (linkedRequest?: OrderRequest) => {
    await recordWhatsAppClick(listing.id, linkedRequest?.id);
    const msg = buildListingInquiryMessage({
      listingTitle: listing.title,
      sellerName: listing.seller_business_name,
      priceLabel: displayPrice,
      neighborhood: listing.neighborhood,
      requestId: linkedRequest?.id,
      quantity: linkedRequest?.quantity ?? quantity,
      fulfillmentLabel: FULFILLMENT_LABELS[linkedRequest?.fulfillment_type ?? fulfillmentType],
      requestedDate: linkedRequest?.requested_date ?? (requestedDate.trim() || undefined),
    });
    await openWhatsAppChat(listing.contact_whatsapp, msg);
  };

  const handleSubmitOrderRequest = async () => {
    if (!isAuthenticated) {
      Alert.alert('Sign In Required', 'Please sign in to submit a Direct Order Request.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign In', onPress: () => router.push('/(auth)/login') },
      ]);
      return;
    }

    if (!customerName.trim() || !customerPhone.trim()) {
      Alert.alert(
        'Contact Info Needed',
        'Please enter your name and phone / WhatsApp number so the seller can confirm your request.'
      );
      return;
    }

    setSubmitting(true);
    const { orderRequest, error } = await createOrderRequest({
      listing,
      quantity,
      fulfillmentType,
      requestedDate,
      customerName,
      customerPhone,
      notes,
    });
    setSubmitting(false);

    if (error) {
      Alert.alert('Could Not Send Request', error);
      return;
    }
    if (orderRequest) {
      setSubmittedRequest(orderRequest);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Listing Header Card */}
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.badgesWrap}>
              <StatusBadge label={categoryMeta.label} variant="primary" icon={categoryMeta.icon} />
              {listing.is_boosted ? (
                <StatusBadge label="Boosted Deal" variant="gold" icon="flash" />
              ) : null}
              {listing.deal_badge ? (
                <StatusBadge label={listing.deal_badge} variant="info" />
              ) : null}
            </View>
            <Pressable onPress={() => toggleSaveListing(listing.id)} hitSlop={10}>
              <Ionicons
                name={isSaved ? 'heart' : 'heart-outline'}
                size={24}
                color={isSaved ? Colors.primary : Colors.textMuted}
              />
            </Pressable>
          </View>

          <Text style={styles.title}>{listing.title}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{displayPrice}</Text>
            {listing.original_price_cents ? (
              <Text style={styles.originalPrice}>
                {formatPriceCents(listing.original_price_cents)}
              </Text>
            ) : null}
          </View>

          <Text style={styles.description}>{listing.description}</Text>

          {/* Fulfillment tags */}
          <View style={styles.fulfillmentRow}>
            {listing.fulfillment_types.map((ft) => (
              <View key={ft} style={styles.fulfillmentChip}>
                <Ionicons name="checkmark-outline" size={14} color={Colors.secondary} />
                <Text style={styles.fulfillmentText}>{FULFILLMENT_LABELS[ft]}</Text>
              </View>
            ))}
          </View>

          {/* Verified Seller Storefront Box */}
          <View style={styles.sellerBox}>
            <View style={styles.sellerHeader}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.secondary} />
              <Text style={styles.sellerName}>{listing.seller_business_name}</Text>
            </View>
            {listing.seller_tagline ? (
              <Text style={styles.sellerTagline}>{listing.seller_tagline}</Text>
            ) : null}
            <Text style={styles.sellerMeta}>
              Verified Cincy Seller • {listing.neighborhood} • {listing.order_requests_count} direct
              requests
            </Text>
          </View>

          {/* Instant WhatsApp & Call Handoff CTAs */}
          <View style={styles.contactRow}>
            <Pressable
              onPress={() => handleDirectWhatsApp()}
              style={[styles.waPrimaryBtn, styles.flex]}
              android_ripple={{ color: Colors.whatsappDark }}
            >
              <Ionicons name="logo-whatsapp" size={19} color="#FFFFFF" />
              <Text style={styles.waPrimaryBtnText}>WhatsApp Seller</Text>
            </Pressable>

            <Pressable
              onPress={() => openPhoneCall(listing.contact_phone || listing.contact_whatsapp)}
              style={styles.callBtn}
              android_ripple={{ color: Colors.secondaryLight }}
            >
              <Ionicons name="call-outline" size={19} color={Colors.secondary} />
              <Text style={styles.callBtnText}>Call</Text>
            </Pressable>
          </View>

          {listing.category === 'festive_specials' ||
          listing.category === 'produce_home_kitchen' ? (
            <View style={styles.disclaimerBox}>
              <Ionicons name="information-circle-outline" size={16} color={Colors.textSecondary} />
              <Text style={styles.disclaimerText}>
                Desi Connect Cincy is a verified local discovery &amp; inquiry platform. Homemade
                food sellers are independently responsible for Ohio Cottage Food / local food safety
                compliance. Confirm ingredients, allergens &amp; payment directly with the seller.
              </Text>
            </View>
          ) : null}
        </View>

        {/* Hybrid Model: Structured Direct Order Request / Booking / Claim Offer Form */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{CATEGORY_CTA_COPY[listing.category].heading}</Text>
          <Text style={styles.sectionSub}>{CATEGORY_CTA_COPY[listing.category].subtitle}</Text>

          {submittedRequest ? (
            <View style={styles.successBox}>
              <View style={styles.successHeader}>
                <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
                <Text style={styles.successTitle}>
                  Request #{submittedRequest.id.slice(0, 8).toUpperCase()} Sent!
                </Text>
              </View>
              <Text style={styles.successCopy}>
                Your request has been saved and shared with {listing.seller_business_name}. Tap
                below to notify them immediately on WhatsApp with your reference ID.
              </Text>
              <Pressable
                onPress={() => handleDirectWhatsApp(submittedRequest)}
                style={styles.waPrimaryBtn}
              >
                <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
                <Text style={styles.waPrimaryBtnText}>Send Request Ref on WhatsApp</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/(tabs)/requests')}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>View My Requests</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={styles.label}>Quantity</Text>
              <View style={styles.qtyRow}>
                <Pressable
                  onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                  style={styles.qtyBtn}
                >
                  <Ionicons name="remove" size={18} color={Colors.text} />
                </Pressable>
                <Text style={styles.qtyValue}>{quantity}</Text>
                <Pressable onPress={() => setQuantity((q) => q + 1)} style={styles.qtyBtn}>
                  <Ionicons name="add" size={18} color={Colors.text} />
                </Pressable>
              </View>

              <Text style={styles.label}>Fulfillment Preference</Text>
              <View style={styles.chipsWrap}>
                {listing.fulfillment_types.map((ft) => (
                  <Pressable
                    key={ft}
                    onPress={() => setFulfillmentType(ft)}
                    style={[styles.chip, fulfillmentType === ft && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, fulfillmentType === ft && styles.chipTextActive]}>
                      {FULFILLMENT_LABELS[ft]}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Preferred Date / Time Slot</Text>
              <TextInput
                value={requestedDate}
                onChangeText={setRequestedDate}
                placeholder="e.g. Saturday 5:00 PM or Diwali Eve"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />

              <Text style={styles.label}>Your Name *</Text>
              <TextInput
                value={customerName}
                onChangeText={setCustomerName}
                placeholder="Your full name"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />

              <Text style={styles.label}>Your Phone / WhatsApp *</Text>
              <TextInput
                value={customerPhone}
                onChangeText={setCustomerPhone}
                placeholder="+1 (513) 555-0142"
                placeholderTextColor={Colors.textMuted}
                keyboardType="phone-pad"
                style={styles.input}
              />

              <Text style={styles.label}>Special Notes (Dietary, Customizations, etc.)</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Less spicy, Jain option, 2 gift boxes..."
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
              />

              <Pressable
                onPress={handleSubmitOrderRequest}
                disabled={submitting}
                android_ripple={{ color: Colors.primaryDark }}
                style={[styles.primaryBtn, submitting && styles.btnDisabled]}
              >
                <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>
                  {submitting ? 'Sending Request...' : CATEGORY_CTA_COPY[listing.category].button}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, padding: Spacing.lg, justifyContent: 'center' },
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  badgesWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 27,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  price: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  originalPrice: {
    fontSize: 14,
    color: Colors.textMuted,
    textDecorationLine: 'line-through',
  },
  description: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  fulfillmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.md,
  },
  fulfillmentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  fulfillmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.secondary,
  },
  sellerBox: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  sellerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sellerName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  sellerTagline: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  sellerMeta: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
    marginTop: 6,
  },
  contactRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
  },
  waPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.whatsapp,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    paddingHorizontal: Spacing.md,
  },
  waPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.secondaryLight,
    borderWidth: 1,
    borderColor: Colors.secondary,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
  },
  callBtnText: {
    color: Colors.secondary,
    fontSize: 14,
    fontWeight: '800',
  },
  disclaimerBox: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.md,
    padding: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.sm,
    alignItems: 'flex-start',
  },
  disclaimerText: {
    flex: 1,
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  qtyBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
    minWidth: 28,
    textAlign: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.md,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  textArea: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radii.pill,
    paddingVertical: 14,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  successBox: {
    backgroundColor: Colors.successBg,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.success,
  },
  successCopy: {
    fontSize: 13,
    color: '#14532D',
    lineHeight: 19,
  },
  secondaryBtn: {
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: Radii.pill,
    backgroundColor: '#FFFFFF',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.success,
  },
});
