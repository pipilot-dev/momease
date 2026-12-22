// Consent before anything about a person is sent to a third-party AI service.
//
// Apple (App Review Guideline 5.1.2(i)) and good practice: say who gets the data, what is sent,
// and ask first. Until she taps "Allow", NOTHING is sent: no chat message, no greeting request, no voice text.

export type AiConsent = "granted" | "declined" | null;

/** True only after an explicit "Allow". Unknown, declined and never-asked all mean "do not send". */
export function canSendToAi(consent: AiConsent | undefined): boolean {
  return consent === "granted";
}

/** Who receives the text. Keep in step with landing/privacy.html (a unit test checks both mention it). */
export const AI_PROVIDER = "a0.dev";
/** The company that runs a0.dev (named in its privacy policy). Apple wants the recipient named, not just a web address. */
export const AI_PROVIDER_COMPANY = "Auraful Inc.";
export const AI_PROVIDER_POLICY_URL = "https://a0.dev/privacy";
export const TTS_PROVIDER = "tts.voice-generator.com";

export const AI_CONSENT_TITLE = "Before you chat";

export function aiConsentParagraphs(voiceAvailable: boolean): string[] {
  const out = [
    `Who gets it: ${AI_PROVIDER_COMPANY} (${AI_PROVIDER}), an AI service run by another company. Your messages leave this app and are processed on that company's servers.`,
    "What is sent: the text of each message you send the companion; a short note saying you are not a mother, if you told us that when you set up the app; and, on the home screen, your first name to write a greeting.",
    "Why: only so the companion can write its reply. We do not control how that company stores or uses what it receives; its own privacy policy applies (link below).",
    "We do not send your email address or other account details, and your journal and mood check-ins stay with us.",
  ];
  if (voiceAvailable) out.push(`If you turn on voice replies, the text of each reply is also sent to a text-to-speech service (${TTS_PROVIDER}).`);
  out.push("You can say no and still use the rest of the app. You can change your mind any time in Settings.");
  return out;
}
