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
import { useAuth } from '../../src/contexts/AuthContext';
import { AndroidElevation, Colors, Radii, Spacing } from '../../src/constants/theme';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, isDemoMode, switchDemoPersona } = useAuth();
  const [loginMode, setLoginMode] = useState<'customer' | 'seller'>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    if (!isDemoMode && (!email.trim() || !password)) {
      Alert.alert('Missing Details', 'Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    const { error } = await signIn(email, password, loginMode);
    setSubmitting(false);

    if (error) {
      Alert.alert('Sign In Failed', error);
      return;
    }
    router.replace(loginMode === 'seller' ? '/(tabs)/seller' : '/(tabs)');
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={styles.logoBadge}>
            <Ionicons name="sparkles" size={28} color={Colors.primary} />
          </View>
          <Text style={styles.brandTitle}>Desi Connect Cincy</Text>
          <Text style={styles.brandSubtitle}>
            Greater Cincinnati&apos;s trusted community hub for festive specials, home kitchens,
            local services &amp; restaurant deals.
          </Text>
        </View>

        {/* Dual Login Switcher: Customer vs Verified Seller */}
        <View style={styles.segmentWrap}>
          <Pressable
            onPress={() => setLoginMode('customer')}
            style={[styles.segmentBtn, loginMode === 'customer' && styles.segmentBtnActive]}
          >
            <Ionicons
              name="person-outline"
              size={18}
              color={loginMode === 'customer' ? '#FFFFFF' : Colors.textSecondary}
            />
            <Text style={[styles.segmentText, loginMode === 'customer' && styles.segmentTextActive]}>
              Customer Login
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setLoginMode('seller')}
            style={[styles.segmentBtn, loginMode === 'seller' && styles.segmentBtnActive]}
          >
            <Ionicons
              name="storefront-outline"
              size={18}
              color={loginMode === 'seller' ? '#FFFFFF' : Colors.textSecondary}
            />
            <Text style={[styles.segmentText, loginMode === 'seller' && styles.segmentTextActive]}>
              Verified Seller
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {loginMode === 'seller'
              ? 'Sign in to Seller Studio'
              : 'Sign in as Cincinnati Community Member'}
          </Text>
          <Text style={styles.cardHint}>
            {loginMode === 'seller'
              ? 'Manage verified listings, incoming direct order requests, Festive Pass & Boosted Deals.'
              : 'Browse verified local sellers, send direct order requests, or connect instantly on WhatsApp.'}
          </Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={Colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor={Colors.textMuted}
            secureTextEntry
            style={styles.input}
          />

          <Pressable
            onPress={handleSignIn}
            disabled={submitting}
            android_ripple={{ color: Colors.primaryDark }}
            style={[styles.primaryBtn, submitting && styles.btnDisabled]}
          >
            <Text style={styles.primaryBtnText}>
              {submitting
                ? 'Signing in...'
                : loginMode === 'seller'
                ? 'Sign In to Seller Studio'
                : 'Sign In as Customer'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push({ pathname: '/(auth)/register', params: { role: loginMode } })}
            style={styles.linkBtn}
          >
            <Text style={styles.linkText}>
              New to Desi Connect Cincy?{' '}
              <Text style={styles.linkAccent}>
                Create {loginMode === 'seller' ? 'Seller' : 'Customer'} Account
              </Text>
            </Text>
          </Pressable>
        </View>

        {isDemoMode ? (
          <View style={styles.demoCard}>
            <Text style={styles.demoTitle}>Local Preview Mode (No .env Supabase keys yet)</Text>
            <Text style={styles.demoSubtitle}>
              Test all roles immediately on Android without configuring Supabase first:
            </Text>
            <View style={styles.demoRow}>
              <Pressable
                onPress={() => {
                  switchDemoPersona('customer');
                  router.replace('/(tabs)');
                }}
                style={styles.demoChip}
              >
                <Text style={styles.demoChipText}>Customer</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  switchDemoPersona('verified_seller');
                  router.replace('/(tabs)/seller');
                }}
                style={styles.demoChip}
              >
                <Text style={styles.demoChipText}>Verified Seller</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  switchDemoPersona('pending_seller');
                  router.replace('/(tabs)/seller');
                }}
                style={styles.demoChip}
              >
                <Text style={styles.demoChipText}>Pending Seller</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  switchDemoPersona('admin');
                  router.replace('/admin/approvals');
                }}
                style={styles.demoChip}
              >
                <Text style={styles.demoChipText}>Admin Queue</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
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
  hero: {
    alignItems: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
  },
  brandSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.pill,
    padding: 4,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: Radii.pill,
  },
  segmentBtnActive: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...AndroidElevation.card,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  cardHint: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginTop: 4,
    marginBottom: Spacing.lg,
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
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  linkBtn: {
    marginTop: Spacing.lg,
    alignItems: 'center',
  },
  linkText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  linkAccent: {
    color: Colors.primary,
    fontWeight: '700',
  },
  demoCard: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.goldLight,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  demoTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  demoSubtitle: {
    fontSize: 12,
    color: '#78350F',
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  demoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  demoChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  demoChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
});
