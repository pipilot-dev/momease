// Web and iOS: analytics is intentionally a no-op (Firebase is wired for Android only; see
// plugins/with-firebase-android.js). analytics.android.ts replaces this file on Android builds.

/** Whether this build collects analytics at all. UI for the consent prompt only shows where this is true. */
export const ANALYTICS_SUPPORTED: boolean = false;

export function initAnalytics(): void {}
export function trackSignUp(): void {}
export function markCheckoutStarted(): void {}
export function trackGoogleSignUp(_userId: string, _onboardingCompleted: boolean): void {}
export async function syncPurchase(_loadStatus: () => Promise<string | undefined>): Promise<void> {}
