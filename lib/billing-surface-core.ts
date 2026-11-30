// Where the app shows paid-plan screens, by platform.
//
// The iPhone and iPad app has no subscription surface at all: no price, no trial, no buy button,
// no checkout, no link to a payment page, and no "Premium" or "Pro" labels. Nothing in the iOS app
// unlocks or changes because of a purchase made elsewhere, so there is nothing to buy with
// In-App Purchase (App Review Guideline 3.1.1). Android and the web keep the normal checkout.

/** True where the app may show the plan screen: price, trial, checkout and manage-billing. */
export function sellsInApp(os: string): boolean {
  return os !== "ios";
}
