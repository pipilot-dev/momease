import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import * as Haptics from "expo-haptics";
import { ShieldCheck } from "lucide-react-native";
import { useTheme } from "../lib/theme-context";
import { ANALYTICS_SUPPORTED } from "../lib/analytics";
import { useAnalyticsConsentStore } from "../lib/stores/analytics-consent-store";
import {
  ANALYTICS_ALLOW_LABEL,
  ANALYTICS_CONSENT_PARAGRAPHS,
  ANALYTICS_CONSENT_TITLE,
  ANALYTICS_DECLINE_LABEL,
} from "../lib/analytics-consent-core";
import { openLink } from "../lib/links";
import { pageUrl } from "../lib/links-core";

/** Asked once, on first launch, before anything is collected. Android only; nowhere else collects analytics. */
export function AnalyticsConsentPrompt() {
  const { theme } = useTheme();
  const consent = useAnalyticsConsentStore((s) => s.consent);
  const hydrated = useAnalyticsConsentStore((s) => s.hydrated);
  const setConsent = useAnalyticsConsentStore((s) => s.setConsent);
  if (!ANALYTICS_SUPPORTED || !hydrated || consent !== null) return null;

  const choose = (value: "granted" | "declined") => {
    Haptics.selectionAsync().catch(() => {});
    setConsent(value);
  };
  // Both buttons share one style and size: saying no must be as easy as saying yes.
  const button = { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: "center" as const, borderWidth: 1.5, borderColor: theme.accent[500] };

  return (
    // onRequestClose is deliberately empty: the back button must not count as an answer.
    <Modal transparent animationType="fade" visible statusBarTranslucent onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <View testID="analytics-consent" accessibilityRole="alert" style={{ width: "100%", maxWidth: 420, maxHeight: "88%", borderRadius: 22, padding: 22, backgroundColor: theme.surface ?? "#FFFFFF" }}>
          <ScrollView>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <ShieldCheck size={20} color={theme.accent[500]} />
              <Text style={{ fontFamily: "Quicksand-Bold", fontSize: 18, color: theme.text.primary, flexShrink: 1 }}>{ANALYTICS_CONSENT_TITLE}</Text>
            </View>
            {ANALYTICS_CONSENT_PARAGRAPHS.map((t) => (
              <Text key={t} style={{ fontFamily: "Quicksand-Medium", fontSize: 14, lineHeight: 21, color: theme.text.secondary, marginBottom: 8 }}>
                {t}
              </Text>
            ))}
            <Text
              accessibilityRole="link"
              onPress={() => openLink(pageUrl("privacy"))}
              style={{ fontFamily: "Quicksand-SemiBold", fontSize: 14, color: theme.accent[500], marginBottom: 16 }}
            >
              Read our privacy policy
            </Text>
          </ScrollView>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity testID="analytics-consent-decline" accessibilityRole="button" activeOpacity={0.8} onPress={() => choose("declined")} style={button}>
              <Text style={{ fontFamily: "Quicksand-Bold", fontSize: 15, color: theme.accent[500] }}>{ANALYTICS_DECLINE_LABEL}</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="analytics-consent-allow" accessibilityRole="button" activeOpacity={0.8} onPress={() => choose("granted")} style={button}>
              <Text style={{ fontFamily: "Quicksand-Bold", fontSize: 15, color: theme.accent[500] }}>{ANALYTICS_ALLOW_LABEL}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
