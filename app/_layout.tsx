import { useEffect } from "react";
import { AppState, Platform, useWindowDimensions } from "react-native";
import * as ScreenOrientation from "expo-screen-orientation";
import { isLargeScreen } from "../lib/orientation-core";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { ThemeProvider, useTheme } from "../lib/theme-context";
import { LockGate } from "../components/LockGate";
import { DialogHost } from "../components/DialogHost";
import { AuthGate } from "../components/AuthGate";
import { AnalyticsConsentPrompt } from "../components/AnalyticsConsentPrompt";
import { initAnalytics, syncPurchase } from "../lib/analytics";
import { fetchStatus } from "../lib/billing";
import { useAuthStore } from "../lib/stores/auth-store";
import { useSettingsStore } from "../lib/stores/settings-store";
import { maybeFireDailyReminder } from "../lib/web-push";
// Side-effect imports: instantiating the persisted stores at launch hydrates
// saved state, re-arms the daily reminder, and registers every store for
// Supabase cloud sync so a login pulls the full account, not just whatever
// screens happen to be mounted.
import "../lib/stores/task-store";
import "../lib/stores/chat-store";
import "../lib/stores/checkin-store";
import "../lib/stores/milestone-store";
import "../lib/stores/sleep-store";
import "../lib/stores/community-store";
import "../lib/stores/notification-store";
import "../lib/stores/subscription-store";
import "../global.css";

SplashScreen.preventAutoHideAsync();
// Android only (a no-op elsewhere): applies the saved analytics choice. Nothing is collected until she allows it.
initAnalytics();

function RootNavigator() {
  const { theme, isDark } = useTheme();
  const { width, height } = useWindowDimensions();

  // Phones stay portrait; tablets, foldables and resizable windows rotate freely.
  const large = isLargeScreen(width, height);
  useEffect(() => {
    if (Platform.OS === "web") return;
    (large ? ScreenOrientation.unlockAsync() : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)).catch(() => {});
  }, [large]);

  // Android analytics: after the 7-day free trial the first charge happens with no screen open, so look again
  // at launch and whenever the app comes back to the front. Does nothing (and no network call) unless a checkout
  // is waiting for its first charge, and never on iOS or web.
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  useEffect(() => {
    if (!signedIn) return;
    const check = () => syncPurchase(async () => (await fetchStatus()).status);
    check();
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") check();
    });
    return () => sub.remove();
  }, [signedIn]);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <LockGate>
      <AuthGate>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
        <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
        <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
        <Stack.Screen name="milestones" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="mood" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="journal" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="sleep" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="breathe" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="checkin" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="friends" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="messages" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="dm" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="set-pin" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="notifications" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="upgrade" options={{ animation: "slide_from_bottom" }} />
      </Stack>
      </AuthGate>
      </LockGate>
      <DialogHost />
      <AnalyticsConsentPrompt />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Quicksand: require("../assets/fonts/Quicksand-Regular.ttf"),
    "Quicksand-Medium": require("../assets/fonts/Quicksand-Medium.ttf"),
    "Quicksand-SemiBold": require("../assets/fonts/Quicksand-SemiBold.ttf"),
    "Quicksand-Bold": require("../assets/fonts/Quicksand-Bold.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  // Fire the daily local reminder on app open if we're past the user's
  // preferred time and haven't already surfaced one today.
  useEffect(() => {
    const { reminderHour, reminderMinute } = useSettingsStore.getState();
    const t = setTimeout(() => {
      maybeFireDailyReminder(reminderHour, reminderMinute).catch(() => {});
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  if (!fontsLoaded) return null;

  return (
    <ThemeProvider>
      <RootNavigator />
    </ThemeProvider>
  );
}
