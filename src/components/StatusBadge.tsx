import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radii, Spacing } from '../constants/theme';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'gold' | 'primary' | 'neutral';

interface StatusBadgeProps {
  label: string;
  variant?: BadgeVariant;
  icon?: keyof typeof Ionicons.glyphMap;
}

const VARIANT_STYLES: Record<BadgeVariant, { bg: string; fg: string }> = {
  success: { bg: Colors.successBg, fg: Colors.success },
  warning: { bg: Colors.warningBg, fg: Colors.warning },
  danger: { bg: Colors.dangerBg, fg: Colors.danger },
  info: { bg: Colors.infoBg, fg: Colors.info },
  gold: { bg: Colors.goldLight, fg: '#92400E' },
  primary: { bg: Colors.primaryLight, fg: Colors.primaryDark },
  neutral: { bg: Colors.surfaceAlt, fg: Colors.textSecondary },
};

export function StatusBadge({ label, variant = 'neutral', icon }: StatusBadgeProps) {
  const palette = VARIANT_STYLES[variant];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={palette.fg} style={styles.icon} /> : null}
      <Text style={[styles.label, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
