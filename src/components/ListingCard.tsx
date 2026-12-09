import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_MAP } from '../constants/categories';
import { formatPriceCents } from '../constants/plans';
import { AndroidElevation, Colors, Radii, Spacing } from '../constants/theme';
import type { MarketplaceListing } from '../types/database';
import { StatusBadge } from './StatusBadge';

interface ListingCardProps {
  listing: MarketplaceListing;
  isSaved?: boolean;
  onPress: () => void;
  onWhatsAppPress: () => void;
  onToggleSave?: () => void;
}

export function ListingCard({
  listing,
  isSaved = false,
  onPress,
  onWhatsAppPress,
  onToggleSave,
}: ListingCardProps) {
  const categoryMeta = CATEGORY_MAP[listing.category];
  const displayPrice = listing.price_label || formatPriceCents(listing.price_cents);

  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: Colors.primaryLight }}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      {/* Top badges row */}
      <View style={styles.topRow}>
        <View style={styles.badgesWrap}>
          <View style={[styles.categoryChip, { backgroundColor: categoryMeta.tintColor }]}>
            <Ionicons name={categoryMeta.icon} size={12} color={categoryMeta.accentColor} />
            <Text style={[styles.categoryText, { color: categoryMeta.accentColor }]}>
              {categoryMeta.shortLabel}
            </Text>
          </View>

          {listing.is_boosted ? (
            <StatusBadge label="Boosted Deal" variant="gold" icon="flash" />
          ) : null}

          {!listing.is_boosted && listing.active_seller_tier === 'festive_pass' ? (
            <StatusBadge label="Festive Pass" variant="primary" icon="sparkles" />
          ) : null}

          {listing.deal_badge ? (
            <StatusBadge label={listing.deal_badge} variant="info" />
          ) : null}
        </View>

        {onToggleSave ? (
          <Pressable
            onPress={onToggleSave}
            hitSlop={10}
            accessibilityLabel={isSaved ? 'Remove from saved' : 'Save listing'}
          >
            <Ionicons
              name={isSaved ? 'heart' : 'heart-outline'}
              size={22}
              color={isSaved ? Colors.primary : Colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>

      {/* Title & description */}
      <Text style={styles.title} numberOfLines={2}>
        {listing.title}
      </Text>
      <Text style={styles.description} numberOfLines={2}>
        {listing.description}
      </Text>

      {/* Verified seller & neighborhood row */}
      <View style={styles.sellerRow}>
        <Ionicons name="checkmark-circle" size={16} color={Colors.secondary} />
        <Text style={styles.sellerName} numberOfLines={1}>
          {listing.seller_business_name}
        </Text>
        <Text style={styles.dot}>•</Text>
        <Ionicons name="location-outline" size={14} color={Colors.textMuted} />
        <Text style={styles.neighborhood}>{listing.neighborhood}</Text>
      </View>

      {/* Footer: Price + Dual Hybrid CTA hint */}
      <View style={styles.footer}>
        <View>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{displayPrice}</Text>
            {listing.original_price_cents ? (
              <Text style={styles.originalPrice}>
                {formatPriceCents(listing.original_price_cents)}
              </Text>
            ) : null}
          </View>
          <Text style={styles.metaStats}>
            {listing.order_requests_count} requests • {listing.whatsapp_clicks_count} WhatsApp chats
          </Text>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onWhatsAppPress();
          }}
          android_ripple={{ color: Colors.whatsappDark }}
          style={styles.waButton}
        >
          <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
          <Text style={styles.waButtonText}>WhatsApp</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  cardPressed: {
    opacity: 0.96,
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
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 22,
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginBottom: Spacing.md,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: Spacing.md,
    paddingVertical: 6,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.sm,
  },
  sellerName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    flexShrink: 1,
  },
  dot: {
    color: Colors.textMuted,
    marginHorizontal: 2,
  },
  neighborhood: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  price: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  originalPrice: {
    fontSize: 12,
    color: Colors.textMuted,
    textDecorationLine: 'line-through',
  },
  metaStats: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  waButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.whatsapp,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    minHeight: 40,
  },
  waButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
