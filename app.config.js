// Lets EAS builds supply the Firebase config as a secret file instead of committing it to this public repo.
// Create the variable once with:  eas env:create --name GOOGLE_SERVICES_JSON --type file --visibility secret --value ./google-services.json
// Locally (and when the variable is unset) the default from app.json applies: ./google-services.json (git-ignored).
module.exports = ({ config }) => {
  const fromEnv = process.env.GOOGLE_SERVICES_JSON;
  if (!fromEnv) return config;
  return { ...config, android: { ...config.android, googleServicesFile: fromEnv } };
};
