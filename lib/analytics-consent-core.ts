// Consent for analytics and ad measurement (Android only). Pure and platform-free so it can be unit-tested.
//
// Nothing is collected or sent to Google until the person taps "Allow": Firebase starts switched off
// (see firebase.json: auto-collection off and every consent default denied) and is only switched on here.
// The choice is device-local: it is never synced to the account, because consent given on another device
// is not consent for this one.

export type AnalyticsConsent = "granted" | "declined" | null;

export const ANALYTICS_CONSENT_STORAGE_KEY = "momease-analytics-consent";

/** True only after an explicit "Allow". Unknown, declined and never-asked all mean "collect nothing". */
export function canTrackAnalytics(consent: AnalyticsConsent | undefined): boolean {
  return consent === "granted";
}

/** The four Google consent signals, all on or all off together. */
export function consentSettingsFor(consent: AnalyticsConsent | undefined) {
  const on = canTrackAnalytics(consent);
  return { analytics_storage: on, ad_storage: on, ad_user_data: on, ad_personalization: on };
}

export const ANALYTICS_CONSENT_TITLE = "Help us measure our ads?";

export const ANALYTICS_CONSENT_PARAGRAPHS: string[] = [
  "Mease uses Google Analytics for Firebase, run by Google, to count installs, sign-ups and purchases that come from our advertising, and to see how the app is used.",
  "If you allow it, Google receives your device's Advertising ID, an app-instance ID, your approximate location (country or city, worked out from a masked IP address), basic device and app details, and events such as creating an account or subscribing. We never send your name, email, chat messages, journal or mood check-ins.",
  "If you say no, nothing is collected and the app works exactly the same. You can change your mind any time in Settings.",
];

export const ANALYTICS_ALLOW_LABEL = "Allow";
export const ANALYTICS_DECLINE_LABEL = "No thanks";
export const ANALYTICS_SETTINGS_TITLE = "Ad measurement & analytics";
export const ANALYTICS_SETTINGS_SUBTITLE = "Share app usage and sign-up and purchase events with Google to measure our ads";
