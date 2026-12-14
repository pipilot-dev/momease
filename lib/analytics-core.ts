// Analytics events sent to Firebase (Android only) so Google Ads can count installs, sign-ups and purchases.
// Pure and platform-free so it can be unit-tested; the SDK itself lives in analytics.android.ts.

import { PREMIUM_PRICE_USD } from "./pricing";

/** Firebase's recommended event names (what Google Ads imports as conversions). */
export const EVENT_SIGN_UP = "sign_up";
export const EVENT_PURCHASE = "purchase";

export interface AnalyticsEvent {
  name: string;
  params: Record<string, string | number>;
}

/** An account was created with email + password. */
export function signUpEvent(): AnalyticsEvent {
  return { name: EVENT_SIGN_UP, params: { method: "email" } };
}

/**
 * The Premium subscription became active. Premium is bought on the web (Stripe Checkout) and is NOT
 * billed through Google Play, so Firebase's automatic `in_app_purchase` never fires for it and this
 * single `purchase` event is not double-counted.
 */
export function purchaseEvent(): AnalyticsEvent {
  return { name: EVENT_PURCHASE, params: { value: PREMIUM_PRICE_USD, currency: "USD" } };
}

/** AsyncStorage flag: set when checkout starts, consumed when premium is first seen afterwards. */
export const PENDING_PURCHASE_KEY = "analytics.pendingPurchase";
