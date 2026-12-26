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

export type SignUpMethod = "email" | "google";

/** An account was created (Firebase's `method` parameter says how). */
export function signUpEvent(method: SignUpMethod = "email"): AnalyticsEvent {
  return { name: EVENT_SIGN_UP, params: { method } };
}

/** AsyncStorage key prefix: one flag per account on this device, so a Google sign-up is counted once. */
export const SIGN_UP_TRACKED_PREFIX = "analytics.signUpTracked.";

/**
 * Whether a Google sign-in should count as a NEW sign-up. The server creates a Google account with onboarding not
 * completed, and returning users have usually finished it, so "not onboarded and not already counted on this
 * device" is a close match for "just created". It can miss a returning user who never finished onboarding.
 */
export function isNewSocialSignUp(onboardingCompleted: boolean, alreadyTracked: boolean): boolean {
  return !onboardingCompleted && !alreadyTracked;
}

/**
 * The first real charge of the Premium subscription went through (see purchaseDecision). Premium is bought on the web (Stripe Checkout) and is NOT
 * billed through Google Play, so Firebase's automatic `in_app_purchase` never fires for it and this
 * single `purchase` event is not double-counted.
 */
export function purchaseEvent(): AnalyticsEvent {
  return { name: EVENT_PURCHASE, params: { value: PREMIUM_PRICE_USD, currency: "USD" } };
}

/** AsyncStorage flag: set when checkout starts, consumed when premium is first seen afterwards. */
export const PENDING_PURCHASE_KEY = "analytics.pendingPurchase";

export type PurchaseDecision = "send" | "clear" | "wait";

/**
 * Premium comes with a 7-day free trial, and Stripe reports "trialing" for it. A trial is not a sale, so the
 * `purchase` event waits for "active", which is the first real charge. A checkout that ended without one
 * (trial cancelled, payment failed) is forgotten; anything still in progress is checked again later.
 */
export function purchaseDecision(pending: boolean, status: string | undefined): PurchaseDecision {
  if (!pending) return "wait";
  if (status === "active") return "send";
  if (status === "trialing" || status === "incomplete" || status === "past_due") return "wait";
  return "clear"; // none, canceled, unpaid, incomplete_expired, unknown
}
