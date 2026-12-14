// Web and iOS: analytics is intentionally a no-op (Firebase is wired for Android only; see
// plugins/with-firebase-android.js). analytics.android.ts replaces this file on Android builds.

export function trackSignUp(): void {}
export function markCheckoutStarted(): void {}
export function trackPurchaseIfPending(_isPremium: boolean): void {}
