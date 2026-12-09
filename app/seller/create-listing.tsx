import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CATEGORIES, FULFILLMENT_LABELS } from '../../src/constants/categories';
import { SELLER_NEIGHBORHOODS } from '../../src/constants/neighborhoods';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { useMarketplace } from '../../src/contexts/MarketplaceContext';
import { EmptyState } from '../../src/components/EmptyState';
import type { FulfillmentType, ListingCategory } from '../../src/types/database';

const ALL_FULFILLMENT_TYPES: FulfillmentType[] = [
  'pickup',
  'local_delivery',
  'dine_in',
  'in_person_service',
];

const EXPIRY_OPTIONS = [
  { days: 3, label: '3 Days (Weekend)' },
  { days: 7, label: '7 Days' },
  { days: 10, label: '10 Days (Festive)' },
  { days: 30, label: '30 Days' },
] as const;

export default function CreateListingScreen() {
  const router = useRouter();
  const { sellerProfile, isVerifiedSeller } = useAuth();
  const { createListing } = useMarketplace();

  const [category, setCategory] = useState<ListingCategory>(
    sellerProfile?.primary_category ?? 'festive_specials'
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priceDollars, setPriceDollars] = useState('');
  const [priceLabel, setPriceLabel] = useState('');
  const [dealBadge, setDealBadge] = useState('');
  const [neighborhood, setNeighborhood] = useState(sellerProfile?.neighborhood ?? 'Mason');
  const [fulfillmentTypes, setFulfillmentTypes] = useState<FulfillmentType[]>(['pickup']);
  const [expiryDays, setExpiryDays] = useState<number>(10);
  const [isFestiveSpotlight, setIsFestiveSpotlight] = useState(category === 'festive_specials');
  const [submitting, setSubmitting] = useState(false);

  if (!isVerifiedSeller) {
    return (
      <View style={styles.centered}>
        <EmptyState
          icon="lock-closed-outline"
          title="Verified Seller Status Required"
          subtitle="Complete seller verification approval before publishing listings to the Greater Cincinnati feed."
          actionLabel="Go to Verification"
          onAction={() => router.replace('/seller/verify')}
        />
      </View>
    );
  }

  const toggleFulfillment = (ft: FulfillmentType) => {
    setFulfillmentTypes((prev) =>
      prev.includes(ft) ? (prev.length > 1 ? prev.filter((item) => item !== ft) : prev) : [...prev, ft]
    );
  };

  const handlePublish = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Missing Information', 'Please enter a listing title and description.');
      return;
    }

    const numericPrice = priceDollars.trim() ? Math.round(parseFloat(priceDollars) * 100) : null;
    if (numericPrice !== null && Number.isNaN(numericPrice)) {
      Alert.alert('Invalid Price', 'Enter a valid dollar amount, e.g. 24 or 19.99.');
      return;
    }

    const availableUntil = new Date(
      Date.now() + expiryDays * 24 * 60 * 60 * 1000
    ).toISOString();

    setSubmitting(true);
    const { error } = await createListing({
      category,
      title,
      description,
      priceCents: numericPrice,
      priceLabel: priceLabel.trim() || (numericPrice ? `$${(numericPrice / 100).toFixed(0)}` : 'Contact Seller'),
      dealBadge: dealBadge.trim() || undefined,
      neighborhood,
      fulfillmentTypes,
      availableUntil,
      isFestiveSpotlight,
    });
    setSubmitting(false);

    if (error) {
      Alert.alert('Publish Failed', error);
      return;
    }

    Alert.alert(
      'Listing Published!',
      'Your offer is now live in the Greater Cincinnati feed with Direct Order Request & WhatsApp handoff enabled.',
      [{ text: 'View Seller Studio', onPress: () => router.replace('/(tabs)/seller') }]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.label}>Category *</Text>
          <View style={styles.chipsWrap}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat.id}
                onPress={() => {
                  setCategory(cat.id);
                  if (cat.id === 'festive_specials') setIsFestiveSpotlight(true);
                }}
                style={[styles.chip, category === cat.id && styles.chipActive]}
              >
                <Text style={[styles.chipText, category === cat.id && styles.chipTextActive]}>
                  {cat.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Listing Title *</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Fresh Diwali Kaju Katli Box (1 lb) or Bridal Mehendi"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Description &amp; Ordering Details *</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Share ingredients, pickup timing, minimum order, or restaurant promo code..."
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={4}
            style={[styles.input, styles.textArea]}
          />

          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={styles.label}>Price (USD)</Text>
              <TextInput
                value={priceDollars}
                onChangeText={setPriceDollars}
                placeholder="24"
                placeholderTextColor={Colors.textMuted}
                keyboardType="decimal-pad"
                style={styles.input}
              />
            </View>
            <View style={styles.flex}>
              <Text style={styles.label}>Display Price Label</Text>
              <TextInput
                value={priceLabel}
                onChangeText={setPriceLabel}
                placeholder="$24 / 1 lb box"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />
            </View>
          </View>

          <Text style={styles.label}>Deal / Promo Badge (Optional)</Text>
          <TextInput
            value={dealBadge}
            onChangeText={setDealBadge}
            placeholder="e.g. Diwali Pre-Order, 20% Off, Weekend Batch"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Fulfillment Options</Text>
          <View style={styles.chipsWrap}>
            {ALL_FULFILLMENT_TYPES.map((ft) => {
              const active = fulfillmentTypes.includes(ft);
              return (
                <Pressable
                  key={ft}
                  onPress={() => toggleFulfillment(ft)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {FULFILLMENT_LABELS[ft]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Neighborhood</Text>
          <View style={styles.chipsWrap}>
            {SELLER_NEIGHBORHOODS.map((area) => (
              <Pressable
                key={area}
                onPress={() => setNeighborhood(area)}
                style={[styles.chip, neighborhood === area && styles.chipActive]}
              >
                <Text style={[styles.chipText, neighborhood === area && styles.chipTextActive]}>
                  {area}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Active Window / Auto-Expiry</Text>
          <View style={styles.chipsWrap}>
            {EXPIRY_OPTIONS.map((opt) => (
              <Pressable
                key={opt.days}
                onPress={() => setExpiryDays(opt.days)}
                style={[styles.chip, expiryDays === opt.days && styles.chipActive]}
              >
                <Text style={[styles.chipText, expiryDays === opt.days && styles.chipTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.switchTitle}>Tag as Festive Spotlight</Text>
              <Text style={styles.switchSub}>
                Highlights seasonal Diwali/Holi/Navratri/Eid listings for Festive Pass sellers.
              </Text>
            </View>
            <Switch
              value={isFestiveSpotlight}
              onValueChange={setIsFestiveSpotlight}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={isFestiveSpotlight ? Colors.primary : '#F4F3F4'}
            />
          </View>

          <Pressable
            onPress={handlePublish}
            disabled={submitting}
            android_ripple={{ color: Colors.primaryDark }}
            style={[styles.submitBtn, submitting && styles.btnDisabled]}
          >
            <Text style={styles.submitBtnText}>
              {submitting ? 'Publishing Listing...' : 'Publish Listing to Cincinnati Feed'}
            </Text>
          </Pressable>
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
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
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
    minHeight: 88,
    textAlignVertical: 'top',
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
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  switchSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  submitBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
