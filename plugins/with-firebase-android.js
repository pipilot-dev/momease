// Android-only wiring for Firebase (Analytics, for Google Ads install / sign-up / purchase tracking).
//
// The stock "@react-native-firebase/app" config plugin also patches the iOS AppDelegate and demands a
// GoogleService-Info.plist. iOS is deliberately NOT part of this change, so we apply only the three
// Android steps it ships: the google-services classpath, the apply-plugin line, and copying
// google-services.json into android/app. Remove this file (and use the stock plugin) if iOS is added later.
const path = require("node:path");
const { withPlugins } = require("expo/config-plugins");

// The package's "exports" map hides plugin/build, so resolve its root via the public "./app.plugin" entry
// and require the Android steps by absolute path.
const pkgRoot = path.dirname(require.resolve("@react-native-firebase/app/app.plugin"));
const {
  withBuildscriptDependency,
  withApplyGoogleServicesPlugin,
  withCopyAndroidGoogleServices,
} = require(path.join(pkgRoot, "plugin", "build", "android"));

module.exports = (config) =>
  withPlugins(config, [withBuildscriptDependency, withApplyGoogleServicesPlugin, withCopyAndroidGoogleServices]);
