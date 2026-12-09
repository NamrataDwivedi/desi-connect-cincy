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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import { CATEGORIES } from '../../src/constants/categories';
import { SELLER_NEIGHBORHOODS } from '../../src/constants/neighborhoods';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';
import type { ListingCategory } from '../../src/types/database';

export default function RegisterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const { signUp } = useAuth();

  const [role, setRole] = useState<'customer' | 'seller'>(
    params.role === 'seller' ? 'seller' : 'customer'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [neighborhood, setNeighborhood] = useState<string>('Mason');
  const [businessName, setBusinessName] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState<ListingCategory>('produce_home_kitchen');
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      Alert.alert('Required Fields', 'Please enter your name, email, and a 6+ character password.');
      return;
    }
    if (role === 'seller' && (!businessName.trim() || !whatsappNumber.trim())) {
      Alert.alert(
        'Seller Details Required',
        'Please enter your Business / Kitchen Name and WhatsApp number so customers can reach you.'
      );
      return;
    }

    setSubmitting(true);
    const { error, needsEmailConfirm } = await signUp({
      email,
      password,
      fullName,
      role,
      neighborhood,
      whatsappNumber,
      businessName: role === 'seller' ? businessName : undefined,
      primaryCategory: role === 'seller' ? primaryCategory : undefined,
    });
    setSubmitting(false);

    if (error) {
      Alert.alert('Sign Up Failed', error);
      return;
    }

    if (needsEmailConfirm) {
      Alert.alert(
        'Confirm Your Email',
        'We sent a verification link to your inbox. Sign in after confirming to continue.'
      );
      router.replace('/(auth)/login');
      return;
    }

    if (role === 'seller') {
      router.replace('/seller/verify');
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Dual Role Selector */}
        <View style={styles.roleRow}>
          <Pressable
            onPress={() => setRole('customer')}
            style={[styles.roleCard, role === 'customer' && styles.roleCardActive]}
          >
            <Ionicons
              name="person"
              size={22}
              color={role === 'customer' ? Colors.primary : Colors.textMuted}
            />
            <Text style={styles.roleTitle}>Customer</Text>
            <Text style={styles.roleSub}>Discover &amp; order locally</Text>
          </Pressable>

          <Pressable
            onPress={() => setRole('seller')}
            style={[styles.roleCard, role === 'seller' && styles.roleCardActive]}
          >
            <Ionicons
              name="storefront"
              size={22}
              color={role === 'seller' ? Colors.primary : Colors.textMuted}
            />
            <Text style={styles.roleTitle}>Seller</Text>
            <Text style={styles.roleSub}>Apply for Verified badge</Text>
          </Pressable>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="e.g. Rohan Kulkarni"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Email *</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={Colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={styles.label}>Password (min 6 chars) *</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Create a secure password"
            placeholderTextColor={Colors.textMuted}
            secureTextEntry
            style={styles.input}
          />

          <Text style={styles.label}>
            WhatsApp Number {role === 'seller' ? '*' : '(Optional for Order Requests)'}
          </Text>
          <TextInput
            value={whatsappNumber}
            onChangeText={setWhatsappNumber}
            placeholder="+1 (513) 555-0192"
            placeholderTextColor={Colors.textMuted}
            keyboardType="phone-pad"
            style={styles.input}
          />

          <Text style={styles.label}>Cincinnati Area / Neighborhood</Text>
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

          {role === 'seller' ? (
            <View style={styles.sellerSection}>
              <View style={styles.verifyBanner}>
                <Ionicons name="shield-checkmark" size={20} color={Colors.secondary} />
                <Text style={styles.verifyBannerText}>
                  All Cincinnati sellers complete a quick verification step before listings go live
                  to keep the community trusted.
                </Text>
              </View>

              <Text style={styles.label}>Business / Home Kitchen / Service Name *</Text>
              <TextInput
                value={businessName}
                onChangeText={setBusinessName}
                placeholder="e.g. Spice Route Home Kitchen"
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
                      style={[
                        styles.chipText,
                        primaryCategory === cat.id && styles.chipTextActive,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <Pressable
            onPress={handleRegister}
            disabled={submitting}
            android_ripple={{ color: Colors.primaryDark }}
            style={[styles.submitBtn, submitting && styles.btnDisabled]}
          >
            <Text style={styles.submitBtnText}>
              {submitting
                ? 'Creating Account...'
                : role === 'seller'
                ? 'Create Account & Continue to Verification'
                : 'Create Customer Account'}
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
  roleRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  roleCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  roleCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  roleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 6,
  },
  roleSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  formCard: {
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
    marginTop: 4,
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.text,
    marginBottom: Spacing.md,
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
  sellerSection: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  verifyBanner: {
    flexDirection: 'row',
    gap: Spacing.sm,
    backgroundColor: Colors.secondaryLight,
    padding: Spacing.md,
    borderRadius: Radii.md,
    marginBottom: Spacing.md,
    alignItems: 'center',
  },
  verifyBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#115E59',
    lineHeight: 17,
    fontWeight: '500',
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  btnDisabled: { opacity: 0.6 },
  submitBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
