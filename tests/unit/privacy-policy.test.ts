import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const html = readFileSync(join(root, "landing/privacy.html"), "utf8");

describe("privacy policy: Android analytics and ad measurement", () => {
  it("names Google Analytics for Firebase, what it collects, why, and how to opt out", () => {
    expect(html).toContain("Google Analytics for Firebase");
    expect(html).toContain("Analytics and ad measurement (Android)");
    expect(html).toContain("Advertising ID");
    expect(html).toContain("approximate location");
    expect(html).toContain("sign-up");
    expect(html).toContain("purchase");
    expect(html).toMatch(/reset or delete your Advertising ID/);
    expect(html).toContain("This is off until you agree");
    expect(html).toContain("nothing is collected or sent to Google unless you tap “Allow”");
    expect(html).toContain("Ad measurement &amp; analytics");
  });

  it("says the iPhone app does not collect it, and no longer claims the app has no analytics or advertising tools", () => {
    expect(html).toContain("The iPhone app does not use analytics or advertising tools");
    expect(html).not.toContain("We do not use analytics or advertising tools in the app");
    expect(html).not.toContain("share it with advertisers, or hand it");
  });
});
