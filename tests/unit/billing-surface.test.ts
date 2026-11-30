import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { sellsInApp } from "../../lib/billing-surface-core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const upgrade = readFileSync(join(root, "app/upgrade.tsx"), "utf8");
const profile = readFileSync(join(root, "app/(tabs)/profile.tsx"), "utf8");

describe("what the iPhone app sells", () => {
  it("sells nothing on iPhone; Android and the web keep checkout", () => {
    expect(sellsInApp("ios")).toBe(false);
    expect(sellsInApp("android")).toBe(true);
    expect(sellsInApp("web")).toBe(true);
  });

  it("iPhone and iPad have no plan screen: the route redirects away before any plan UI renders", () => {
    expect(upgrade).toContain('if (!sellsInApp(Platform.OS)) return <Redirect href="/(tabs)/profile" />;');
    const redirectAt = upgrade.indexOf("<Redirect href");
    const planUiAt = upgrade.indexOf("PREMIUM_PRICE_LABEL", redirectAt);
    expect(planUiAt).toBeGreaterThan(redirectAt);
  });

  it("the iOS code has no link to a payment or account page and no manage-on-web wording", () => {
    for (const banned of ["WEB_ACCOUNT_URL", "MANAGE_ON_WEB_LABEL", "Manage your subscription", "app.mease.mom/upgrade", "managed on the website"]) {
      expect(upgrade).not.toContain(banned);
      expect(profile).not.toContain(banned);
    }
  });

  it("the profile hides the Subscription row, the Premium/Pro labels and the membership badge on iPhone", () => {
    expect(profile).toContain('...(sellsInApp(Platform.OS)\n          ? [');
    expect(profile).toContain('label: "Upgrade to Premium"');
    expect(profile).not.toContain('"Subscription"');
    expect(profile).toContain("{sellsInApp(Platform.OS) && (");
  });

  it("the iPhone profile does not send people to the Google Play listing", () => {
    expect(profile).toContain('Platform.OS === "ios" ? [] : [{ icon: Star');
  });
});

describe("Apple token revocation needs the authorization code", () => {
  const service = readFileSync(join(root, "lib/auth-service.ts"), "utf8");
  it("both Apple sign-in and Connect Apple send it to the server", () => {
    expect(service.match(/authorizationCode: cred\.authorizationCode \?\? undefined/g)).toHaveLength(2);
  });
});
