import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES } from '../../src/constants/categories';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { useMarketplace } from '../../src/contexts/MarketplaceContext';
import { ListingCard } from '../../src/components/ListingCard';
import { EmptyState } from '../../src/components/EmptyState';
import { buildListingInquiryMessage, openWhatsAppChat } from '../../src/lib/whatsapp';
import type { ListingCategory, MarketplaceListing } from '../../src/types/database';

export default function CategoriesScreen() {
  const router = useRouter();
  const { listings, savedListingIds, recordWhatsAppClick, toggleSaveListing } = useMarketplace();
  const [activeCategory, setActiveCategory] = useState<ListingCategory>('festive_specials');

  const countsByCategory = useMemo(() => {
    return CATEGORIES.reduce(
      (acc, cat) => {
        acc[cat.id] = listings.filter((l) => l.category === cat.id).length;
        return acc;
      },
      {} as Record<ListingCategory, number>
    );
  }, [listings]);

  const categoryListings = useMemo(
    () => listings.filter((l) => l.category === activeCategory),
    [activeCategory, listings]
  );

  const selectedMeta = CATEGORIES.find((c) => c.id === activeCategory)!;

  const handleWhatsApp = async (listing: MarketplaceListing) => {
    await recordWhatsAppClick(listing.id);
    const msg = buildListingInquiryMessage({
      listingTitle: listing.title,
      sellerName: listing.seller_business_name,
      priceLabel: listing.price_label,
      neighborhood: listing.neighborhood,
    });
    await openWhatsAppChat(listing.contact_whatsapp, msg);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.intro}>
        Explore all 4 curated Greater Cincinnati Indian community categories:
      </Text>

      {/* 2x2 Category Hub Grid */}
      <View style={styles.grid}>
        {CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => setActiveCategory(cat.id)}
              android_ripple={{ color: cat.tintColor }}
              style={[
                styles.catCard,
                isSelected && { borderColor: cat.accentColor, backgroundColor: cat.tintColor },
              ]}
            >
              <View style={[styles.iconWrap, { backgroundColor: cat.tintColor }]}>
                <Ionicons name={cat.icon} size={22} color={cat.accentColor} />
              </View>
              <Text style={styles.catTitle} numberOfLines={2}>
                {cat.label}
              </Text>
              <Text style={styles.catCount}>{countsByCategory[cat.id]} active</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Selected Category Overview */}
      <View style={[styles.detailBanner, { borderLeftColor: selectedMeta.accentColor }]}>
        <Text style={styles.detailTitle}>{selectedMeta.label}</Text>
        <Text style={styles.detailDesc}>{selectedMeta.description}</Text>
        <View style={styles.examplesRow}>
          {selectedMeta.examples.map((ex) => (
            <View key={ex} style={styles.exampleChip}>
              <Text style={styles.exampleText}>{ex}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Filtered Listings */}
      {categoryListings.length > 0 ? (
        categoryListings.map((item) => (
          <ListingCard
            key={item.id}
            listing={item}
            isSaved={savedListingIds.includes(item.id)}
            onPress={() => router.push(`/listing/${item.id}`)}
            onWhatsAppPress={() => handleWhatsApp(item)}
            onToggleSave={() => toggleSaveListing(item.id)}
          />
        ))
      ) : (
        <EmptyState
          icon={selectedMeta.icon}
          title={`No listings yet in ${selectedMeta.shortLabel}`}
          subtitle="Are you a local seller in Cincinnati? Apply for Verified Seller status and be the first to post here!"
          actionLabel="Open Seller Studio"
          onAction={() => router.push('/(tabs)/seller')}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  intro: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  catCard: {
    width: '47.5%',
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  catTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 19,
    minHeight: 38,
  },
  catCount: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    marginTop: 4,
  },
  detailBanner: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Spacing.md,
    borderLeftWidth: 4,
    marginBottom: Spacing.lg,
    ...AndroidElevation.card,
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  detailDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginTop: 4,
  },
  examplesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: Spacing.sm,
  },
  exampleChip: {
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  exampleText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
});
