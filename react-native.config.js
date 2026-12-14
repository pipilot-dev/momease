// Firebase is Android-only for now: keep the native pods out of the iOS build so the App Store binary
// is unchanged (no GoogleService-Info.plist, no static-frameworks requirement).
module.exports = {
  dependencies: {
    "@react-native-firebase/app": { platforms: { ios: null } },
    "@react-native-firebase/analytics": { platforms: { ios: null } },
  },
};
