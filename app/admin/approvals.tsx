import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_MAP } from '../../src/constants/categories';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { StatusBadge } from '../../src/components/StatusBadge';
import { EmptyState } from '../../src/components/EmptyState';

export default function AdminApprovalsScreen() {
  const router = useRouter();
  const { isAdmin, pendingApplications, reviewSellerApplication } = useAuth();
  const [rejectionNotes, setRejectionNotes] = useState<Record<string, string>>({});

  if (!isAdmin) {
    return (
      <View style={styles.centered}>
        <EmptyState
          icon="shield-outline"
          title="Admin Access Only"
          subtitle="Seller verification approvals are restricted to Desi Connect Cincy community administrators."
          actionLabel="Back to Account"
          onAction={() => router.replace('/(tabs)/account')}
        />
      </View>
    );
  }

  const handleDecision = async (sellerId: string, decision: 'approved' | 'rejected') => {
    const { error } = await reviewSellerApplication(
      sellerId,
      decision,
      decision === 'rejected' ? rejectionNotes[sellerId] : undefined
    );
    if (error) {
      Alert.alert('Review Action Failed', error);
      return;
    }
    Alert.alert(
      decision === 'approved' ? 'Seller Approved' : 'Seller Application Rejected',
      decision === 'approved'
        ? 'The seller now has Verified Seller status and can publish listings immediately.'
        : 'Feedback has been recorded so the seller can update and resubmit.'
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.headerSub}>
        Review seller applications to enforce community trust across Greater Cincinnati.
      </Text>

      {pendingApplications.length === 0 ? (
        <EmptyState
          icon="checkmark-done-circle-outline"
          title="Verification queue is clear!"
          subtitle="All submitted Cincinnati seller applications have been reviewed."
        />
      ) : (
        pendingApplications.map((app) => {
          const catMeta = CATEGORY_MAP[app.primary_category];
          return (
            <View key={app.id} style={styles.card}>
              <View style={styles.topRow}>
                <Text style={styles.bizName}>{app.business_name}</Text>
                <StatusBadge
                  label={app.verification_status === 'pending' ? 'Pending Review' : 'Rejected'}
                  variant={app.verification_status === 'pending' ? 'warning' : 'danger'}
                />
              </View>

              <Text style={styles.meta}>
                {catMeta.label} • {app.neighborhood} • WhatsApp: {app.whatsapp_number}
              </Text>

              {app.tagline ? <Text style={styles.tagline}>{app.tagline}</Text> : null}
              {app.description ? <Text style={styles.desc}>{app.description}</Text> : null}

              {app.instagram_handle ? (
                <Text style={styles.detailLine}>Social: {app.instagram_handle}</Text>
              ) : null}
              {app.verification_doc_url ? (
                <Text style={styles.detailLine}>Doc / Proof: {app.verification_doc_url}</Text>
              ) : null}
              {app.verification_notes ? (
                <Text style={styles.detailLine}>Applicant Notes: {app.verification_notes}</Text>
              ) : null}

              <TextInput
                value={rejectionNotes[app.id] ?? ''}
                onChangeText={(text) =>
                  setRejectionNotes((prev) => ({ ...prev, [app.id]: text }))
                }
                placeholder="Optional feedback if rejecting (e.g. please add WhatsApp or cottage food details)"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />

              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => handleDecision(app.id, 'approved')}
                  style={styles.approveBtn}
                  android_ripple={{ color: Colors.whatsappDark }}
                >
                  <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.approveBtnText}>Approve Seller</Text>
                </Pressable>

                <Pressable
                  onPress={() => handleDecision(app.id, 'rejected')}
                  style={styles.rejectBtn}
                >
                  <Text style={styles.rejectBtnText}>Request Changes</Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, padding: Spacing.lg, justifyContent: 'center' },
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  headerSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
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
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: 4,
  },
  bizName: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.secondary,
    marginBottom: Spacing.sm,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  desc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginBottom: Spacing.sm,
  },
  detailLine: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 3,
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.text,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.success,
    paddingVertical: 12,
    borderRadius: Radii.pill,
  },
  approveBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  rejectBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerBg,
  },
  rejectBtnText: {
    color: Colors.danger,
    fontWeight: '800',
    fontSize: 13,
  },
});
