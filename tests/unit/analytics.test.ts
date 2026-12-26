import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EVENT_PURCHASE, EVENT_SIGN_UP, isNewSocialSignUp, purchaseDecision, purchaseEvent, signUpEvent } from "../../lib/analytics-core";
import { PREMIUM_PRICE_USD } from "../../lib/pricing";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const app = JSON.parse(readFileSync(join(root, "app.json"), "utf8")).expo;
const appConfig = createRequire(import.meta.url)(join(root, "app.config.js")) as (ctx: { config: any }) => any;
const rnConfig = createRequire(import.meta.url)(join(root, "react-native.config.js")) as {
  dependencies: Record<string, { platforms: Record<string, unknown> }>;
};

describe("Firebase Analytics events (Google Ads conversions)", () => {
  it("uses Firebase's standard event names", () => {
    expect(signUpEvent().name).toBe(EVENT_SIGN_UP);
    expect(EVENT_SIGN_UP).toBe("sign_up");
    expect(purchaseEvent().name).toBe(EVENT_PURCHASE);
    expect(EVENT_PURCHASE).toBe("purchase");
  });

  it("sends the purchase value and currency Google Ads needs, from the real price", () => {
    expect(purchaseEvent().params).toEqual({ value: PREMIUM_PRICE_USD, currency: "USD" });
  });

  it("labels the sign-up method: email by default, google for Google accounts", () => {
    expect(signUpEvent().params).toEqual({ method: "email" });
    expect(signUpEvent("google").params).toEqual({ method: "google" });
  });

  it("counts a Google sign-in as a sign-up only for a new-looking account, once per device", () => {
    expect(isNewSocialSignUp(false, false)).toBe(true); // just created: onboarding not done, never counted
    expect(isNewSocialSignUp(true, false)).toBe(false); // returning user who finished onboarding
    expect(isNewSocialSignUp(false, true)).toBe(false); // already counted on this device
  });

  it("sends purchase at the first real charge, never at trial start", () => {
    expect(purchaseDecision(true, "trialing")).toBe("wait"); // free trial: not a sale yet
    expect(purchaseDecision(true, "active")).toBe("send"); // first charge went through
    expect(purchaseDecision(true, "incomplete")).toBe("wait");
    expect(purchaseDecision(true, "past_due")).toBe("wait");
    expect(purchaseDecision(true, "canceled")).toBe("clear"); // trial cancelled: forget this checkout
    expect(purchaseDecision(true, "none")).toBe("clear");
    expect(purchaseDecision(false, "active")).toBe("wait"); // no checkout was started from the app: do nothing
  });

  it("is Android-only: iOS keeps its binary unchanged", () => {
    expect(app.android.package).toBe("com.momease.app");
    expect(app.android.googleServicesFile).toBe("./google-services.json");
    expect(app.ios.googleServicesFile).toBeUndefined();
    expect(app.plugins).toContain("./plugins/with-firebase-android.js");
    expect(app.plugins).not.toContain("@react-native-firebase/app");
    for (const pkg of ["@react-native-firebase/app", "@react-native-firebase/analytics"]) {
      expect(rnConfig.dependencies[pkg].platforms.ios).toBeNull();
    }
  });
  it("lets EAS supply google-services.json as a file variable, so it never has to be committed", () => {
    const prev = process.env.GOOGLE_SERVICES_JSON;
    try {
      delete process.env.GOOGLE_SERVICES_JSON;
      expect(appConfig({ config: app }).android.googleServicesFile).toBe("./google-services.json");
      process.env.GOOGLE_SERVICES_JSON = "/eas/build/google-services.json";
      const withEnv = appConfig({ config: app });
      expect(withEnv.android.googleServicesFile).toBe("/eas/build/google-services.json");
      expect(withEnv.android.package).toBe("com.momease.app");
    } finally {
      if (prev === undefined) delete process.env.GOOGLE_SERVICES_JSON;
      else process.env.GOOGLE_SERVICES_JSON = prev;
    }
  });
});
