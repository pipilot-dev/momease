import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ANALYTICS_CONSENT_STORAGE_KEY, type AnalyticsConsent } from "../analytics-consent-core";

// Device-local on purpose: no cloud sync (so no attachPersistence), see analytics-consent-core.ts.
interface AnalyticsConsentState {
  consent: AnalyticsConsent;
  hydrated: boolean;
  setConsent: (value: AnalyticsConsent) => void;
}

export const useAnalyticsConsentStore = create<AnalyticsConsentState>((set) => ({
  consent: null,
  hydrated: false,
  setConsent: (value) => {
    set({ consent: value });
    AsyncStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, JSON.stringify({ consent: value })).catch(() => {});
  },
}));

AsyncStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY)
  .then((raw) => {
    if (!raw) return;
    try {
      const v = (JSON.parse(raw) as { consent?: AnalyticsConsent }).consent;
      if (v === "granted" || v === "declined") useAnalyticsConsentStore.setState({ consent: v });
    } catch {
      // corrupt value: treat as never asked
    }
  })
  .catch(() => {})
  .finally(() => useAnalyticsConsentStore.setState({ hydrated: true }));
