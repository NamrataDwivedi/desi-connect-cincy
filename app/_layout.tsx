import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/contexts/AuthContext';
import { MarketplaceProvider } from '../src/contexts/MarketplaceContext';
import { Colors } from '../src/constants/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <MarketplaceProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: Colors.surface },
              headerTintColor: Colors.text,
              headerTitleStyle: { fontWeight: '700' },
              contentStyle: { backgroundColor: Colors.background },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen
              name="listing/[id]"
              options={{ title: 'Listing Details' }}
            />
            <Stack.Screen
              name="seller/verify"
              options={{ title: 'Seller Verification' }}
            />
            <Stack.Screen
              name="seller/create-listing"
              options={{ title: 'Post a Community Listing' }}
            />
            <Stack.Screen
              name="seller/plans"
              options={{ title: 'Seller Plans & Boosts' }}
            />
            <Stack.Screen
              name="admin/approvals"
              options={{ title: 'Seller Verification Queue' }}
            />
          </Stack>
        </MarketplaceProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
