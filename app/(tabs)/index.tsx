import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES } from '../../src/constants/categories';
import { CINCINNATI_NEIGHBORHOODS } from '../../src/constants/neighborhoods';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { useMarketplace } from '../../src/contexts/MarketplaceContext';
import { ListingCard } from '../../src/components/ListingCard';
import { EmptyState } from '../../src/components/EmptyState';
import { buildListingInquiryMessage, openWhatsAppChat } from '../../src/lib/whatsapp';
import type { ListingCategory, MarketplaceListing } from '../../src/types/database';

export default function ExploreScreen() {
  const router = useRouter();
  const { profile, isDemoMode } = useAuth();
  const {
    listings,
    banners,
    savedListingIds,
    isRefreshing,
    refreshMarketplace,
    recordWhatsAppClick,
    toggleSaveListing,
  } = useMarketplace();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ListingCategory | 'all'>('all');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState<string>('All Greater Cincinnati');
  const [dateFilter, setDateFilter] = useState<'all' | 'weekend' | 'festive'>('all');

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const fiveDaysFromNow = Date.now() + 5 * 24 * 60 * 60 * 1000;
    return listings.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (
        selectedNeighborhood !== 'All Greater Cincinnati' &&
        item.neighborhood.toLowerCase() !== selectedNeighborhood.toLowerCase()
      ) {
        return false;
      }
      if (dateFilter === 'weekend') {
        const endsSoon =
          item.available_until !== null &&
          new Date(item.available_until).getTime() <= fiveDaysFromNow;
        if (!endsSoon && !item.is_boosted) return false;
      }
      if (dateFilter === 'festive') {
        if (!item.is_festive_spotlight && item.category !== 'festive_specials') return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.seller_business_name.toLowerCase().includes(q) ||
        item.neighborhood.toLowerCase().includes(q)
      );
    });
  }, [dateFilter, listings, searchQuery, selectedCategory, selectedNeighborhood]);

  const handleQuickWhatsApp = async (listing: MarketplaceListing) => {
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
    <FlatList
      data={filteredListings}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.listContent}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refreshMarketplace}
          colors={[Colors.primary]}
        />
      }
      ListHeaderComponent={
        <View>
          {/* Welcome & Neighborhood Context */}
          <View style={styles.greetingRow}>
            <View style={styles.greetingLeft}>
              <Text style={styles.greetingTitle}>
                Namaste{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}!
              </Text>
              <Text style={styles.greetingSub}>
                Greater Cincinnati Indian Community Marketplace
              </Text>
            </View>
            {isDemoMode ? (
              <Pressable
                onPress={() => router.push('/(tabs)/account')}
                style={styles.demoPill}
              >
                <Text style={styles.demoPillText}>Preview Mode</Text>
              </Pressable>
            ) : null}
          </View>

          {/* Search Bar */}
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={18} color={Colors.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search Diwali sweets, tiffin, Mehendi, biryani..."
              placeholderTextColor={Colors.textMuted}
              style={styles.searchInput}
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          {/* Admin-Managed Featured Banners: Cincinnati Weekend Deals & Festive Specials */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.bannersStrip}
          >
            {banners.map((banner) => (
              <Pressable
                key={banner.id}
                onPress={() => {
                  if (banner.slug === 'cincinnati-weekend-deals') {
                    setDateFilter('weekend');
                    setSelectedCategory('all');
                  } else if (banner.target_category) {
                    setSelectedCategory(banner.target_category);
                    setDateFilter('all');
                  }
                }}
                style={[styles.festiveBanner, { backgroundColor: banner.accent_hex || Colors.primary }]}
                android_ripple={{ color: Colors.primaryDark }}
              >
                <View style={styles.festiveBannerTextWrap}>
                  <View style={styles.festiveTagRow}>
                    <Ionicons name="sparkles" size={14} color="#FEF3C7" />
                    <Text style={styles.festiveTag}>{banner.eyebrow}</Text>
                  </View>
                  <Text style={styles.festiveHeadline} numberOfLines={2}>
                    {banner.title}
                  </Text>
                  <Text style={styles.festiveSub} numberOfLines={2}>
                    {banner.subtitle}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
              </Pressable>
            ))}
          </ScrollView>

          {/* 4 Category Filter Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalPills}
          >
            <Pressable
              onPress={() => setSelectedCategory('all')}
              style={[styles.catPill, selectedCategory === 'all' && styles.catPillActive]}
            >
              <Text
                style={[styles.catPillText, selectedCategory === 'all' && styles.catPillTextActive]}
              >
                All Categories
              </Text>
            </Pressable>
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setSelectedCategory(cat.id)}
                  style={[styles.catPill, active && styles.catPillActive]}
                >
                  <Ionicons
                    name={cat.icon}
                    size={14}
                    color={active ? '#FFFFFF' : cat.accentColor}
                  />
                  <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                    {cat.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Neighborhood Filter Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.neighborhoodPills}
          >
            {CINCINNATI_NEIGHBORHOODS.map((area) => {
              const active = selectedNeighborhood === area;
              return (
                <Pressable
                  key={area}
                  onPress={() => setSelectedNeighborhood(area)}
                  style={[styles.areaChip, active && styles.areaChipActive]}
                >
                  <Ionicons
                    name="location-outline"
                    size={12}
                    color={active ? Colors.secondary : Colors.textMuted}
                  />
                  <Text style={[styles.areaChipText, active && styles.areaChipTextActive]}>
                    {area}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Active Dates Filter Row */}
          <View style={styles.dateFilterRow}>
            {(
              [
                { id: 'all', label: 'All Active Dates' },
                { id: 'weekend', label: 'This Weekend / Ending Soon' },
                { id: 'festive', label: 'Festive Windows' },
              ] as const
            ).map((opt) => {
              const active = dateFilter === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setDateFilter(opt.id)}
                  style={[styles.dateChip, active && styles.dateChipActive]}
                >
                  <Text style={[styles.dateChipText, active && styles.dateChipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {selectedCategory === 'all'
                ? 'Verified Community Listings'
                : CATEGORIES.find((c) => c.id === selectedCategory)?.label}
            </Text>
            <Text style={styles.sectionCount}>{filteredListings.length} active</Text>
          </View>
        </View>
      }
      renderItem={({ item }) => (
        <ListingCard
          listing={item}
          isSaved={savedListingIds.includes(item.id)}
          onPress={() => router.push(`/listing/${item.id}`)}
          onWhatsAppPress={() => handleQuickWhatsApp(item)}
          onToggleSave={() => toggleSaveListing(item.id)}
        />
      )}
      ListEmptyComponent={
        <EmptyState
          icon="search-outline"
          title="No matching listings in this area"
          subtitle="Try switching back to All Greater Cincinnati or clearing your active dates filter."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearchQuery('');
            setSelectedCategory('all');
            setSelectedNeighborhood('All Greater Cincinnati');
            setDateFilter('all');
          }}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  greetingLeft: {
    flex: 1,
  },
  greetingTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.text,
  },
  greetingSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  demoPill: {
    backgroundColor: Colors.goldLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  demoPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    ...AndroidElevation.card,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    paddingVertical: 2,
  },
  bannersStrip: {
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  festiveBanner: {
    width: 312,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    ...AndroidElevation.raised,
  },
  festiveBannerTextWrap: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  festiveTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  festiveTag: {
    color: '#FEF3C7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  festiveHeadline: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
  },
  festiveSub: {
    color: '#FFEDD5',
    fontSize: 12,
    marginTop: 4,
  },
  dateFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.md,
  },
  dateChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateChipActive: {
    backgroundColor: Colors.goldLight,
    borderColor: Colors.gold,
  },
  dateChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  dateChipTextActive: {
    color: '#92400E',
  },
  horizontalPills: {
    gap: 8,
    paddingVertical: 4,
    marginBottom: Spacing.sm,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    borderRadius: Radii.pill,
  },
  catPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  catPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  catPillTextActive: {
    color: '#FFFFFF',
  },
  neighborhoodPills: {
    gap: 6,
    paddingVertical: 4,
    marginBottom: Spacing.md,
  },
  areaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  areaChipActive: {
    backgroundColor: Colors.secondaryLight,
    borderColor: Colors.secondary,
  },
  areaChipText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  areaChipTextActive: {
    color: Colors.secondary,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionCount: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
});
