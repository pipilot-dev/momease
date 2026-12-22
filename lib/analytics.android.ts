// Android: Firebase Analytics, only after the person has allowed it (see analytics-consent-core.ts).
// first_open / session / app_open are logged automatically by the SDK once collection is on; the two
// events below are the ones Google Ads needs us to send. Never throws into the app.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAnalytics, logEvent, resetAnalyticsData, setAnalyticsCollectionEnabled, setConsent } from "@react-native-firebase/analytics";
import { PENDING_PURCHASE_KEY, purchaseEvent, signUpEvent, type AnalyticsEvent } from "./analytics-core";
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
  send(signUpEvent());
}

/** Call when the user is sent to Stripe Checkout, so the next "premium" we see counts as a purchase. */
export function markCheckoutStarted(): void {
  if (!allowed()) return;
  AsyncStorage.setItem(PENDING_PURCHASE_KEY, "1").catch(() => {});
}

/** Call whenever subscription status refreshes; logs `purchase` once per checkout that actually completes. */
export function trackPurchaseIfPending(isPremium: boolean): void {
  if (!isPremium) return;
  AsyncStorage.getItem(PENDING_PURCHASE_KEY)
    .then((pending) => {
      if (pending !== "1") return;
      return AsyncStorage.removeItem(PENDING_PURCHASE_KEY).then(() => send(purchaseEvent()));
    })
    .catch(() => {});
}
