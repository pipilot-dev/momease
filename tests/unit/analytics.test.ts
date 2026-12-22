import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EVENT_PURCHASE, EVENT_SIGN_UP, purchaseEvent, signUpEvent } from "../../lib/analytics-core";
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
