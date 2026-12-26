import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { canTrackAnalytics, consentSettingsFor } from "../../lib/analytics-consent-core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");

const fb = vi.hoisted(() => ({
  getAnalytics: vi.fn(() => ({})),
  logEvent: vi.fn(),
  setConsent: vi.fn(async () => {}),
  setAnalyticsCollectionEnabled: vi.fn(async () => {}),
  resetAnalyticsData: vi.fn(async () => {}),
}));
vi.mock("@react-native-firebase/analytics", () => fb);
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: { getItem: vi.fn(async () => null), setItem: vi.fn(async () => {}), removeItem: vi.fn(async () => {}) },
}));

describe("analytics consent: the rules", () => {
  it("only an explicit Allow counts", () => {
    expect(canTrackAnalytics("granted")).toBe(true);
    expect(canTrackAnalytics("declined")).toBe(false);
    expect(canTrackAnalytics(null)).toBe(false);
    expect(canTrackAnalytics(undefined)).toBe(false);
  });

  it("all four Google consent signals follow the choice together", () => {
    expect(consentSettingsFor("granted")).toEqual({ analytics_storage: true, ad_storage: true, ad_user_data: true, ad_personalization: true });
    expect(consentSettingsFor("declined")).toEqual({ analytics_storage: false, ad_storage: false, ad_user_data: false, ad_personalization: false });
    expect(consentSettingsFor(null)).toEqual({ analytics_storage: false, ad_storage: false, ad_user_data: false, ad_personalization: false });
  });

  it("Firebase starts switched off: auto-collection and every consent default are denied in firebase.json", () => {
    const cfg = JSON.parse(read("firebase.json"))["react-native"];
    expect(cfg.analytics_auto_collection_enabled).toBe(false);
    for (const k of ["analytics_default_allow_analytics_storage", "analytics_default_allow_ad_storage", "analytics_default_allow_ad_user_data", "analytics_default_allow_ad_personalization_signals"]) {
      expect(cfg[k], k).toBe(false);
    }
  });
});

describe("analytics consent: nothing is logged before Allow (Android module)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("logs nothing until consent is granted, logs after, and stops after withdrawal", async () => {
    const { useAnalyticsConsentStore } = await import("../../lib/stores/analytics-consent-store");
    const android = await import("../../lib/analytics.android");
    useAnalyticsConsentStore.setState({ consent: null, hydrated: true });

    android.trackSignUp();
    expect(fb.logEvent).not.toHaveBeenCalled();

    useAnalyticsConsentStore.setState({ consent: "declined" });
    android.trackSignUp();
    expect(fb.logEvent).not.toHaveBeenCalled();

    useAnalyticsConsentStore.setState({ consent: "granted" });
    android.trackSignUp();
    expect(fb.logEvent).toHaveBeenCalledWith(expect.anything(), "sign_up", { method: "email" });

    fb.logEvent.mockClear();
    useAnalyticsConsentStore.setState({ consent: "declined" });
    android.trackSignUp();
    expect(fb.logEvent).not.toHaveBeenCalled();
  });

  it("applying a choice switches Firebase collection and consent, and clears its data on withdrawal", async () => {
    const android = await import("../../lib/analytics.android");

    await android.applyAnalyticsConsent("granted", null);
    expect(fb.setConsent).toHaveBeenLastCalledWith(expect.anything(), { analytics_storage: true, ad_storage: true, ad_user_data: true, ad_personalization: true });
    expect(fb.setAnalyticsCollectionEnabled).toHaveBeenLastCalledWith(expect.anything(), true);
    expect(fb.resetAnalyticsData).not.toHaveBeenCalled();

    await android.applyAnalyticsConsent("declined", "granted");
    expect(fb.setAnalyticsCollectionEnabled).toHaveBeenLastCalledWith(expect.anything(), false);
    expect(fb.setConsent).toHaveBeenLastCalledWith(expect.anything(), { analytics_storage: false, ad_storage: false, ad_user_data: false, ad_personalization: false });
    expect(fb.resetAnalyticsData).toHaveBeenCalledTimes(1);

    fb.resetAnalyticsData.mockClear();
    await android.applyAnalyticsConsent("declined", null); // a first "no thanks" has nothing to clear
    expect(fb.resetAnalyticsData).not.toHaveBeenCalled();
  });

  it("a purchase is not recorded without consent, even after checkout started", async () => {
    const { useAnalyticsConsentStore } = await import("../../lib/stores/analytics-consent-store");
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default as unknown as { getItem: ReturnType<typeof vi.fn> };
    const android = await import("../../lib/analytics.android");
    AsyncStorage.getItem.mockResolvedValue("1");
    useAnalyticsConsentStore.setState({ consent: "declined", hydrated: true });
    await android.syncPurchase(async () => "active");
    expect(fb.logEvent).not.toHaveBeenCalled();
    AsyncStorage.getItem.mockResolvedValue(null);
  });
});

describe("analytics: purchase after the free trial", () => {
  it("logs purchase only once the first charge is active, and only once", async () => {
    const { useAnalyticsConsentStore } = await import("../../lib/stores/analytics-consent-store");
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default as unknown as {
      getItem: ReturnType<typeof vi.fn>;
      removeItem: ReturnType<typeof vi.fn>;
    };
    const android = await import("../../lib/analytics.android");
    fb.logEvent.mockClear();
    AsyncStorage.removeItem.mockClear();
    useAnalyticsConsentStore.setState({ consent: "granted", hydrated: true });
    AsyncStorage.getItem.mockResolvedValue("1"); // a checkout is waiting

    await android.syncPurchase(async () => "trialing"); // free trial started: not a sale
    expect(fb.logEvent).not.toHaveBeenCalled();
    expect(AsyncStorage.removeItem).not.toHaveBeenCalled();

    await android.syncPurchase(async () => "active"); // first charge
    expect(fb.logEvent).toHaveBeenCalledTimes(1);
    expect(fb.logEvent).toHaveBeenCalledWith(expect.anything(), "purchase", { value: 5, currency: "USD" });
    expect(AsyncStorage.removeItem).toHaveBeenCalledTimes(1);

    AsyncStorage.getItem.mockResolvedValue(null); // flag cleared: later "active" checks do nothing
    const load = vi.fn(async () => "active");
    await android.syncPurchase(load);
    expect(load).not.toHaveBeenCalled(); // no network call when nothing is waiting
    expect(fb.logEvent).toHaveBeenCalledTimes(1);
  });
});

describe("analytics consent: the screens", () => {
  it("web and iOS collect nothing and show no prompt", () => {
    const stub = read("lib/analytics.ts");
    expect(stub).toMatch(/ANALYTICS_SUPPORTED: boolean = false/);
    expect(read("lib/analytics.android.ts")).toMatch(/ANALYTICS_SUPPORTED: boolean = true/);
    expect(read("components/AnalyticsConsentPrompt.tsx")).toContain("!ANALYTICS_SUPPORTED");
  });

  it("the prompt is asked at launch, gives Allow and No thanks the same weight, and the back button is not an answer", () => {
    const layout = read("app/_layout.tsx");
    expect(layout).toContain("<AnalyticsConsentPrompt />");
    expect(layout).toContain("initAnalytics();");
    const prompt = read("components/AnalyticsConsentPrompt.tsx");
    expect(prompt).toContain('testID="analytics-consent-allow"');
    expect(prompt).toContain('testID="analytics-consent-decline"');
    expect((prompt.match(/style=\{button\}/g) ?? []).length).toBe(2);
    expect(prompt).toContain("onRequestClose={() => {}}");
  });

  it("Settings can withdraw or grant consent later", () => {
    const s = read("app/settings.tsx");
    expect(s).toContain('testID="analytics-consent-switch"');
    expect(s).toContain("ANALYTICS_SUPPORTED &&");
  });

  it("the choice is device-local: the store is not registered for cloud sync", () => {
    const store = read("lib/stores/analytics-consent-store.ts");
    expect(store).not.toMatch(/from "\.\.\/(persist|cloud-sync)"/);
  });
});
