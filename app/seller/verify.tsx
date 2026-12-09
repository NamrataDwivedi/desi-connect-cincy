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
  const [legalFullName, setLegalFullName] = useState(profile?.full_name ?? '');
  const [tagline, setTagline] = useState(sellerProfile?.tagline ?? '');
  const [description, setDescription] = useState(sellerProfile?.description ?? '');
  const [primaryCategory, setPrimaryCategory] = useState<ListingCategory>(
    sellerProfile?.primary_category ?? 'produce_home_kitchen'
  );
  const [neighborhood, setNeighborhood] = useState(
    sellerProfile?.neighborhood ?? profile?.neighborhood ?? 'Mason'
  );
  const [privateStreetAddress, setPrivateStreetAddress] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [phoneNumber, setPhoneNumber] = useState(
    sellerProfile?.phone_number ?? profile?.phone ?? ''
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
  const [cottageFoodAck, setCottageFoodAck] = useState(
    Boolean(sellerProfile?.cottage_food_acknowledged)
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
    if (!privateStreetAddress.trim() || !zipCode.trim()) {
      Alert.alert(
        'Local Cincinnati Address Check',
        'Please enter your local street address and ZIP code for private admin verification (never shown publicly).'
      );
      return;
    }
    if (!cottageFoodAck) {
      Alert.alert(
        'Compliance Acknowledgment Required',
        'Please acknowledge that you are responsible for complying with Ohio Cottage Food & local business rules.'
      );
      return;
    }

    setSubmitting(true);
    const { error } = await submitSellerVerification({
      business_name: businessName,
      legal_full_name: legalFullName,
      tagline,
      description,
      primary_category: primaryCategory,
      neighborhood,
      private_street_address: privateStreetAddress,
      zip_code: zipCode,
      phone_number: phoneNumber || whatsappNumber,
      whatsapp_number: whatsappNumber,
      instagram_handle: instagramHandle,
      verification_doc_url: verificationDocUrl,
      verification_notes: verificationNotes,
      cottage_food_acknowledged: cottageFoodAck,
    });
    setSubmitting(false);

    if (error) {
      Alert.alert('Submission Failed', error);
      return;
    }

    Alert.alert(
      'Application Submitted!',
      'Your Seller Verification application (including private phone & local Cincy address check) is now pending admin review.',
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
              Phone + ID + local Cincinnati address check approved by our admin team. Private
              address &amp; ID documents are stored in RLS-protected admin-only tables &amp; private
              Supabase Storage.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionHeading}>1. Public Storefront Details</Text>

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

          <Text style={styles.label}>Public Cincinnati Neighborhood</Text>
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

          <Text style={styles.label}>WhatsApp Number (Customer Handoff) *</Text>
          <TextInput
            value={whatsappNumber}
            onChangeText={setWhatsappNumber}
            placeholder="+1 (513) 555-0188"
            placeholderTextColor={Colors.textMuted}
            keyboardType="phone-pad"
            style={styles.input}
          />

          <Text style={styles.label}>Phone Number (Tap-to-Call &amp; Verification)</Text>
          <TextInput
            value={phoneNumber}
            onChangeText={setPhoneNumber}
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

          <Text style={styles.label}>Instagram / Facebook / Portfolio Handle (Optional)</Text>
          <TextInput
            value={instagramHandle}
            onChangeText={setInstagramHandle}
            placeholder="@yourcincykitchen"
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
            style={styles.input}
          />

          {/* Private Admin-Only Verification Section */}
          <View style={styles.privateBox}>
            <View style={styles.privateHeader}>
              <Ionicons name="lock-closed" size={16} color={Colors.secondary} />
              <Text style={styles.sectionHeading}>
                2. Private Verification Check (Admin Only)
              </Text>
            </View>
            <Text style={styles.privateHint}>
              Never displayed publicly. Used solely to verify you are a real Greater Cincinnati
              seller.
            </Text>

            <Text style={styles.label}>Owner Legal Full Name *</Text>
            <TextInput
              value={legalFullName}
              onChangeText={setLegalFullName}
              placeholder="As shown on your ID"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <View style={styles.row}>
              <View style={styles.flexTwo}>
                <Text style={styles.label}>Local Cincinnati Street Address *</Text>
                <TextInput
                  value={privateStreetAddress}
                  onChangeText={setPrivateStreetAddress}
                  placeholder="1234 Mason Montgomery Rd"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />
              </View>
              <View style={styles.flex}>
                <Text style={styles.label}>ZIP Code *</Text>
                <TextInput
                  value={zipCode}
                  onChangeText={setZipCode}
                  placeholder="45040"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.label}>
              ID / Address Proof / Cottage Food Doc Reference (Optional)
            </Text>
            <TextInput
              value={verificationDocUrl}
              onChangeText={setVerificationDocUrl}
              placeholder="Supabase Storage path or verification link"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              style={styles.input}
            />

            <Text style={styles.label}>Notes for Community Reviewer</Text>
            <TextInput
              value={verificationNotes}
              onChangeText={setVerificationNotes}
              placeholder="e.g. Active in Mason/West Chester community groups, Ohio Cottage Food compliant"
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={2}
              style={[styles.input, styles.textArea]}
            />
          </View>

          {/* Ohio Cottage Food & Discovery Platform Compliance Acknowledgment */}
          <View style={styles.complianceBox}>
            <View style={styles.flex}>
              <Text style={styles.complianceTitle}>
                Ohio Cottage Food &amp; Seller Responsibility *
              </Text>
              <Text style={styles.complianceCopy}>
                I understand Desi Connect Cincy is a local discovery &amp; inquiry platform and that
                I am responsible for complying with Ohio Cottage Food labeling/rules and local
                regulations for items or services I offer.
              </Text>
            </View>
            <Switch
              value={cottageFoodAck}
              onValueChange={setCottageFoodAck}
              trackColor={{ false: Colors.border, true: Colors.secondaryLight }}
              thumbColor={cottageFoodAck ? Colors.secondary : '#F4F3F4'}
            />
          </View>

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
  flexTwo: { flex: 2 },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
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
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: Spacing.sm,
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
  privateBox: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  privateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  privateHint: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  complianceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  complianceTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  complianceCopy: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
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
