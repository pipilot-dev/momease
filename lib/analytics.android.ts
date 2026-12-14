// Android: Firebase Analytics. first_open / session / app_open are logged automatically by the SDK;
// the two events below are the ones Google Ads needs us to send. Never throws into the app.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAnalytics, logEvent } from "@react-native-firebase/analytics";
import { PENDING_PURCHASE_KEY, purchaseEvent, signUpEvent, type AnalyticsEvent } from "./analytics-core";

function send(e: AnalyticsEvent): void {
  try {
    logEvent(getAnalytics(), e.name, e.params);
  } catch {
    // Firebase not initialised (e.g. no google-services.json in a dev build): analytics must never break the app.
  }
}

export function trackSignUp(): void {
  send(signUpEvent());
}

/** Call when the user is sent to Stripe Checkout, so the next "premium" we see counts as a purchase. */
export function markCheckoutStarted(): void {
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
