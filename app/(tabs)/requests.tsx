import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FULFILLMENT_LABELS } from '../../src/constants/categories';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { useMarketplace } from '../../src/contexts/MarketplaceContext';
import { EmptyState } from '../../src/components/EmptyState';
import { StatusBadge, type BadgeVariant } from '../../src/components/StatusBadge';
import { buildListingInquiryMessage, openWhatsAppChat } from '../../src/lib/whatsapp';
import type { OrderRequest, OrderRequestStatus } from '../../src/types/database';

const STATUS_BADGE_MAP: Record<OrderRequestStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: 'Pending Seller', variant: 'warning' },
  accepted: { label: 'Accepted', variant: 'success' },
  completed: { label: 'Completed', variant: 'info' },
  declined: { label: 'Declined', variant: 'danger' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
};

export default function RequestsScreen() {
  const router = useRouter();
  const { profile, isAuthenticated } = useAuth();
  const { orderRequests, updateOrderRequestStatus, recordWhatsAppClick } = useMarketplace();
  const [viewMode, setViewMode] = useState<'sent' | 'incoming'>(
    profile?.role === 'seller' ? 'incoming' : 'sent'
  );

  const displayedRequests = useMemo(() => {
    if (!profile) return [];
    if (viewMode === 'incoming') {
      return orderRequests.filter((r) => r.seller_id === profile.id);
    }
    return orderRequests.filter((r) => r.customer_id === profile.id);
  }, [orderRequests, profile, viewMode]);

  const handleStatusUpdate = async (
    req: OrderRequest,
    nextStatus: OrderRequestStatus,
    note?: string
  ) => {
    const { error } = await updateOrderRequestStatus(req.id, nextStatus, note);
    if (error) {
      Alert.alert('Update Failed', error);
    }
  };

  const handleWhatsAppFollowUp = async (req: OrderRequest) => {
    const phone =
      viewMode === 'incoming' ? req.customer_phone : req.seller_whatsapp || '';
    const msg =
      viewMode === 'incoming'
        ? `Namaste ${req.customer_name}! Regarding your Desi Connect Cincy order request #${req.id
            .slice(0, 8)
            .toUpperCase()} for ${req.listing_title || 'our listing'} (Qty: ${req.quantity}).`
        : buildListingInquiryMessage({
            listingTitle: req.listing_title || 'Listing',
            sellerName: req.seller_business_name || 'Seller',
            priceLabel: req.listing_price_label,
            requestId: req.id,
            quantity: req.quantity,
            fulfillmentLabel: FULFILLMENT_LABELS[req.fulfillment_type],
            requestedDate: req.requested_date,
          });

    await recordWhatsAppClick(req.listing_id, req.id);
    await openWhatsAppChat(phone, msg);
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.centered}>
        <EmptyState
          icon="receipt-outline"
          title="Sign in to track Direct Order Requests"
          subtitle="Send structured order requests to verified Cincinnati sellers and follow up seamlessly on WhatsApp."
          actionLabel="Sign In / Register"
          onAction={() => router.push('/(auth)/login')}
        />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {profile?.role === 'seller' || profile?.role === 'admin' ? (
        <View style={styles.toggleRow}>
          <Pressable
            onPress={() => setViewMode('incoming')}
            style={[styles.toggleBtn, viewMode === 'incoming' && styles.toggleBtnActive]}
          >
            <Text style={[styles.toggleText, viewMode === 'incoming' && styles.toggleTextActive]}>
              Incoming Seller Requests
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setViewMode('sent')}
            style={[styles.toggleBtn, viewMode === 'sent' && styles.toggleBtnActive]}
          >
            <Text style={[styles.toggleText, viewMode === 'sent' && styles.toggleTextActive]}>
              My Sent Requests
            </Text>
          </Pressable>
        </View>
      ) : null}

      {displayedRequests.length === 0 ? (
        <EmptyState
          icon="bag-handle-outline"
          title={
            viewMode === 'incoming'
              ? 'No incoming order requests yet'
              : 'No direct order requests yet'
          }
          subtitle={
            viewMode === 'incoming'
              ? 'When customers request your festive boxes, tiffins, or Mehendi slots, they will appear here.'
              : 'Browse local listings and tap "Send Direct Order Request" or "Chat on WhatsApp" to order.'
          }
          actionLabel="Explore Listings"
          onAction={() => router.push('/(tabs)')}
        />
      ) : (
        displayedRequests.map((req) => {
          const badge = STATUS_BADGE_MAP[req.status];
          return (
            <View key={req.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.refCode}>#{req.id.slice(0, 8).toUpperCase()}</Text>
                <StatusBadge label={badge.label} variant={badge.variant} />
              </View>

              <Text style={styles.listingTitle} numberOfLines={2}>
                {req.listing_title || 'Community Listing'}
              </Text>

              <Text style={styles.metaText}>
                {viewMode === 'incoming'
                  ? `Customer: ${req.customer_name} (${req.customer_phone})`
                  : `Seller: ${req.seller_business_name || 'Verified Seller'}`}
              </Text>

              <View style={styles.detailsRow}>
                <Text style={styles.detailChip}>Qty: {req.quantity}</Text>
                <Text style={styles.detailChip}>{FULFILLMENT_LABELS[req.fulfillment_type]}</Text>
                {req.requested_date ? (
                  <Text style={styles.detailChip}>{req.requested_date}</Text>
                ) : null}
              </View>

              {req.notes ? (
                <Text style={styles.notesText}>Note: &ldquo;{req.notes}&rdquo;</Text>
              ) : null}

              {req.seller_response ? (
                <View style={styles.responseBox}>
                  <Text style={styles.responseLabel}>Seller Reply:</Text>
                  <Text style={styles.responseText}>{req.seller_response}</Text>
                </View>
              ) : null}

              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => handleWhatsAppFollowUp(req)}
                  style={styles.waBtn}
                  android_ripple={{ color: Colors.whatsappDark }}
                >
                  <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
                  <Text style={styles.waBtnText}>
                    {viewMode === 'incoming' ? 'Message Customer' : 'WhatsApp Seller'}
                  </Text>
                </Pressable>

                {viewMode === 'incoming' && req.status === 'pending' ? (
                  <>
                    <Pressable
                      onPress={() =>
                        handleStatusUpdate(
                          req,
                          'accepted',
                          'Order request accepted! Please confirm pickup details on WhatsApp.'
                        )
                      }
                      style={styles.acceptBtn}
                    >
                      <Text style={styles.acceptBtnText}>Accept</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        handleStatusUpdate(
                          req,
                          'declined',
                          'Sorry, this batch/slot is currently full.'
                        )
                      }
                      style={styles.declineBtn}
                    >
                      <Text style={styles.declineBtnText}>Decline</Text>
                    </Pressable>
                  </>
                ) : null}

                {viewMode === 'incoming' && req.status === 'accepted' ? (
                  <Pressable
                    onPress={() => handleStatusUpdate(req, 'completed')}
                    style={styles.acceptBtn}
                  >
                    <Text style={styles.acceptBtnText}>Mark Completed</Text>
                  </Pressable>
                ) : null}

                {viewMode === 'sent' && req.status === 'pending' ? (
                  <Pressable
                    onPress={() => handleStatusUpdate(req, 'cancelled')}
                    style={styles.declineBtn}
                  >
                    <Text style={styles.declineBtnText}>Cancel</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        })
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
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.pill,
    padding: 4,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    alignItems: 'center',
  },
  toggleBtnActive: {
    backgroundColor: Colors.primary,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  refCode: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  listingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  detailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: Spacing.sm,
  },
  detailChip: {
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.sm,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  notesText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: Spacing.sm,
  },
  responseBox: {
    backgroundColor: Colors.secondaryLight,
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    marginBottom: Spacing.md,
  },
  responseLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.secondary,
  },
  responseText: {
    fontSize: 12,
    color: '#115E59',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  waBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.whatsapp,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
  waBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  acceptBtn: {
    backgroundColor: Colors.secondary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
  acceptBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  declineBtn: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
  declineBtnText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
});
