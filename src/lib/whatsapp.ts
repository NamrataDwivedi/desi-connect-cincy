import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

/**
 * Strips formatting characters and normalizes US 10-digit numbers to E.164 digits (1XXXXXXXXXX).
 */
export function normalizeWhatsAppDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `1${digits}`;
  }
  return digits;
}

export function buildListingInquiryMessage(params: {
  listingTitle: string;
  sellerName: string;
  priceLabel?: string | null;
  neighborhood?: string;
  requestId?: string;
  quantity?: number;
  fulfillmentLabel?: string;
  requestedDate?: string | null;
}): string {
  const lines = [
    `Namaste ${params.sellerName}! I found your listing on Desi Connect Cincy:`,
    `• Listing: ${params.listingTitle}`,
  ];

  if (params.priceLabel) {
    lines.push(`• Offer / Price: ${params.priceLabel}`);
  }
  if (params.neighborhood) {
    lines.push(`• Area: ${params.neighborhood}`);
  }
  if (params.requestId) {
    lines.push(`• Direct Order Request Ref: #${params.requestId.slice(0, 8).toUpperCase()}`);
  }
  if (params.quantity && params.quantity > 0) {
    lines.push(`• Quantity: ${params.quantity}`);
  }
  if (params.fulfillmentLabel) {
    lines.push(`• Preference: ${params.fulfillmentLabel}`);
  }
  if (params.requestedDate) {
    lines.push(`• Preferred Date/Time: ${params.requestedDate}`);
  }

  lines.push('Could you please confirm availability and pickup/payment details?');
  return lines.join('\n');
}

export function buildMonetizationActivationMessage(params: {
  businessName: string;
  planName: string;
  priceDisplay: string;
  listingTitle?: string;
}): string {
  const lines = [
    'Hi Desi Connect Cincy Team,',
    `I would like to activate a seller plan/boost:`,
    `• Business: ${params.businessName}`,
    `• Tier: ${params.planName} (${params.priceDisplay})`,
  ];
  if (params.listingTitle) {
    lines.push(`• Listing to Boost: ${params.listingTitle}`);
  }
  lines.push('Please share the Zelle / Stripe payment link to activate.');
  return lines.join('\n');
}

export async function openWhatsAppChat(rawPhone: string, message: string): Promise<boolean> {
  const digits = normalizeWhatsAppDigits(rawPhone);
  if (!digits) {
    Alert.alert(
      'WhatsApp Number Unavailable',
      'This seller has not added a valid WhatsApp number yet.'
    );
    return false;
  }

  const encodedText = encodeURIComponent(message);
  const nativeUrl = `whatsapp://send?phone=${digits}&text=${encodedText}`;
  const webUrl = `https://wa.me/${digits}?text=${encodedText}`;

  try {
    const canOpenNative = await Linking.canOpenURL(nativeUrl);
    if (canOpenNative) {
      await Linking.openURL(nativeUrl);
      return true;
    }
    await Linking.openURL(webUrl);
    return true;
  } catch {
    Alert.alert(
      'Could Not Open WhatsApp',
      'Please make sure WhatsApp or a web browser is installed on your Android device.'
    );
    return false;
  }
}

export async function openPhoneCall(rawPhone: string): Promise<boolean> {
  const digits = normalizeWhatsAppDigits(rawPhone);
  if (!digits) {
    Alert.alert('Phone Unavailable', 'This seller has not listed a phone number yet.');
    return false;
  }

  const telUrl = `tel:+${digits}`;
  try {
    await Linking.openURL(telUrl);
    return true;
  } catch {
    Alert.alert('Could Not Place Call', 'Unable to launch the phone dialer on this device.');
    return false;
  }
}
