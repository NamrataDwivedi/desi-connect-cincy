import React, { useState } from 'react';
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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES } from '../../src/constants/categories';
import { SELLER_NEIGHBORHOODS } from '../../src/constants/neighborhoods';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import type { ListingCategory } from '../../src/types/database';

export default function SellerVerificationScreen() {
  const router = useRouter();
  const { profile, sellerProfile, submitSellerVerification } = useAuth();

  const [businessName, setBusinessName] = useState(sellerProfile?.business_name ?? '');
  const [tagline, setTagline] = useState(sellerProfile?.tagline ?? '');
  const [description, setDescription] = useState(sellerProfile?.description ?? '');
  const [primaryCategory, setPrimaryCategory] = useState<ListingCategory>(
    sellerProfile?.primary_category ?? 'produce_home_kitchen'
  );
  const [neighborhood, setNeighborhood] = useState(
    sellerProfile?.neighborhood ?? profile?.neighborhood ?? 'Mason'
  );
  const [whatsappNumber, setWhatsappNumber] = useState(
    sellerProfile?.whatsapp_number ?? profile?.whatsapp_number ?? ''
  );
  const [instagramHandle, setInstagramHandle] = useState(sellerProfile?.instagram_handle ?? '');
  const [verificationDocUrl, setVerificationDocUrl] = useState(
    sellerProfile?.verification_doc_url ?? ''
  );
  const [verificationNotes, setVerificationNotes] = useState(
    sellerProfile?.verification_notes ?? ''
  );
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!businessName.trim() || !whatsappNumber.trim()) {
      Alert.alert(
        'Required Details',
        'Please provide your Business / Kitchen Name and WhatsApp Number.'
      );
      return;
    }

    setSubmitting(true);
    const { error } = await submitSellerVerification({
      business_name: businessName,
      tagline,
      description,
      primary_category: primaryCategory,
      neighborhood,
      whatsapp_number: whatsappNumber,
      instagram_handle: instagramHandle,
      verification_doc_url: verificationDocUrl,
      verification_notes: verificationNotes,
    });
    setSubmitting(false);

    if (error) {
      Alert.alert('Submission Failed', error);
      return;
    }

    Alert.alert(
      'Application Submitted!',
      'Your Seller Verification application is now pending review by the Cincinnati community admin team.',
      [{ text: 'Go to Seller Studio', onPress: () => router.replace('/(tabs)/seller') }]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.infoBanner}>
          <Ionicons name="shield-checkmark" size={24} color={Colors.secondary} />
          <View style={styles.flex}>
            <Text style={styles.infoTitle}>Verified Seller Approval Flow</Text>
            <Text style={styles.infoCopy}>
              To keep Desi Connect Cincy trusted, we verify every local home kitchen, festive vendor,
              Mehendi artist, and restaurant before listings go live.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Business / Home Kitchen / Service Name *</Text>
          <TextInput
            value={businessName}
            onChangeText={setBusinessName}
            placeholder="e.g. Mason Mithai & Snacks"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Short Tagline</Text>
          <TextInput
            value={tagline}
            onChangeText={setTagline}
            placeholder="e.g. Small-batch Gujarati snacks & festival hampers"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Primary Category</Text>
          <View style={styles.chipsWrap}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat.id}
                onPress={() => setPrimaryCategory(cat.id)}
                style={[styles.chip, primaryCategory === cat.id && styles.chipActive]}
              >
                <Text
                  style={[styles.chipText, primaryCategory === cat.id && styles.chipTextActive]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Greater Cincinnati Neighborhood</Text>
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

          <Text style={styles.label}>WhatsApp Business Number (for Customer Handoff) *</Text>
          <TextInput
            value={whatsappNumber}
            onChangeText={setWhatsappNumber}
            placeholder="+1 (513) 555-0188"
            placeholderTextColor={Colors.textMuted}
            keyboardType="phone-pad"
            style={styles.input}
          />

          <Text style={styles.label}>About Your Offerings</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Describe your food, service, or restaurant specialties..."
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={3}
            style={[styles.input, styles.textArea]}
          />

          <Text style={styles.label}>Instagram / Facebook / Portfolio Link (Optional)</Text>
          <TextInput
            value={instagramHandle}
            onChangeText={setInstagramHandle}
            placeholder="@yourcincykitchen"
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={styles.label}>
            Ohio Cottage Food / Business License / Reference Link (Optional)
          </Text>
          <TextInput
            value={verificationDocUrl}
            onChangeText={setVerificationDocUrl}
            placeholder="https://..."
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={styles.label}>Notes for Community Reviewer</Text>
          <TextInput
            value={verificationNotes}
            onChangeText={setVerificationNotes}
            placeholder="e.g. Active in Mason/West Chester WhatsApp groups, Ohio Cottage Food compliant"
            placeholderTextColor={Colors.textMuted}
            multiline
            numberOfLines={2}
            style={[styles.input, styles.textArea]}
          />

          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            android_ripple={{ color: Colors.primaryDark }}
            style={[styles.submitBtn, submitting && styles.btnDisabled]}
          >
            <Text style={styles.submitBtnText}>
              {submitting ? 'Submitting for Verification...' : 'Submit Verification Application'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  infoBanner: {
    flexDirection: 'row',
    gap: Spacing.md,
    backgroundColor: Colors.secondaryLight,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    marginBottom: Spacing.md,
    alignItems: 'center',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.secondary,
  },
  infoCopy: {
    fontSize: 12,
    color: '#115E59',
    lineHeight: 18,
    marginTop: 2,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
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
    minHeight: 72,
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
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  btnDisabled: { opacity: 0.6 },
  submitBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
