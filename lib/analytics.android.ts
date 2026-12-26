// Android: Firebase Analytics, only after the person has allowed it (see analytics-consent-core.ts).
// first_open / session / app_open are logged automatically by the SDK once collection is on; the two
// events below are the ones Google Ads needs us to send. Never throws into the app.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAnalytics, logEvent, resetAnalyticsData, setAnalyticsCollectionEnabled, setConsent } from "@react-native-firebase/analytics";
import { PENDING_PURCHASE_KEY, SIGN_UP_TRACKED_PREFIX, isNewSocialSignUp, purchaseDecision, purchaseEvent, signUpEvent, type AnalyticsEvent } from "./analytics-core";
import { canTrackAnalytics, consentSettingsFor, type AnalyticsConsent } from "./analytics-consent-core";
import { useAnalyticsConsentStore } from "./stores/analytics-consent-store";

export const ANALYTICS_SUPPORTED: boolean = true;

const allowed = () => canTrackAnalytics(useAnalyticsConsentStore.getState().consent);

function send(e: AnalyticsEvent): void {
  if (!allowed()) return; // no consent, no event
  try {
    logEvent(getAnalytics(), e.name, e.params);
  } catch {
    // Firebase not initialised (e.g. no google-services.json in a dev build): analytics must never break the app.
  }
}

/** Switch Firebase collection and the Google consent signals to match the saved choice. */
export async function applyAnalyticsConsent(consent: AnalyticsConsent, previous: AnalyticsConsent = null): Promise<void> {
  try {
    const analytics = getAnalytics();
    await setConsent(analytics, consentSettingsFor(consent));
    await setAnalyticsCollectionEnabled(analytics, canTrackAnalytics(consent));
    // Withdrawing consent also clears what Firebase holds on this device (new app-instance ID on a later opt-in).
    if (canTrackAnalytics(previous) && !canTrackAnalytics(consent)) await resetAnalyticsData(analytics);
  } catch {
    // Firebase unavailable: nothing is collected anyway.
  }
}

let started = false;

/** Call once at launch: applies the saved choice, then follows every later change (the prompt and Settings). */
export function initAnalytics(): void {
  if (started) return;
  started = true;
  let last: AnalyticsConsent = null;
  const apply = (consent: AnalyticsConsent) => {
    const previous = last;
    last = consent;
    applyAnalyticsConsent(consent, previous).catch(() => {});
  };
  apply(useAnalyticsConsentStore.getState().consent);
  useAnalyticsConsentStore.subscribe((s, prev) => {
    if (s.consent !== prev.consent) apply(s.consent);
  });
}

export function trackSignUp(): void {
  send(signUpEvent("email"));
}

/** Google sign-in: counted as a sign-up only when the account looks newly created (see isNewSocialSignUp). */
export function trackGoogleSignUp(userId: string, onboardingCompleted: boolean): void {
  if (!allowed()) return;
  const key = SIGN_UP_TRACKED_PREFIX + userId;
  AsyncStorage.getItem(key)
    .then((seen) => {
      if (!isNewSocialSignUp(onboardingCompleted, seen === "1")) return;
      return AsyncStorage.setItem(key, "1").then(() => send(signUpEvent("google")));
    })
    .catch(() => {});
}

/** Call when the user is sent to Stripe Checkout, so the first real charge afterwards counts as a purchase. */
export function markCheckoutStarted(): void {
  if (!allowed()) return;
  AsyncStorage.setItem(PENDING_PURCHASE_KEY, "1").catch(() => {});
}

/**
 * Logs `purchase` once per checkout, when the subscription first becomes "active" (the first charge after the
 * free trial), never at trial start. `loadStatus` is only called when a checkout is waiting, so it costs nothing
 * for everyone else.
 */
export async function syncPurchase(loadStatus: () => Promise<string | undefined>): Promise<void> {
  try {
    if (!allowed()) return;
    const pending = (await AsyncStorage.getItem(PENDING_PURCHASE_KEY)) === "1";
    if (!pending) return;
    const decision = purchaseDecision(pending, await loadStatus());
    if (decision === "wait") return;
    await AsyncStorage.removeItem(PENDING_PURCHASE_KEY);
    if (decision === "send") send(purchaseEvent());
  } catch {
    // Offline or Firebase unavailable: try again at the next launch / return to the app.
  }
}
