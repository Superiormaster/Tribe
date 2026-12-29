const fs = require("fs");
const path = require("path");

const isTesting = process.env.APP_VARIANT === "testing";

const PRODUCTION_PROJECT_ID =
  "ad105594-dc33-4bcb-aeb8-a3caca39d319";

const TESTING_PROJECT_ID =
  "ccc6df0b-0d0d-4fc8-83b6-b4ace2b8e1b7";

const androidFirebase = isTesting
  ? "./google-services-testing.json"
  : "./google-services.json";

const iosFirebase = isTesting
  ? "./GoogleService-Info-testing.plist"
  : "./GoogleService-Info.plist";

for (const file of [androidFirebase, iosFirebase]) {
  if (!fs.existsSync(path.join(__dirname, file))) {
    throw new Error(`Required Firebase configuration is missing: ${file}`);
  }
}

module.exports = ({ config }) => {
  const base = config;

  return {
    ...base,

    name: isTesting ? "Tribe Testing" : "Tribe",
    slug: isTesting ? "mobile-testing" : "mobile",
    scheme: isTesting ? "tribe-testing" : "mobile",

    ios: {
      ...base.ios,
      bundleIdentifier: isTesting
        ? "com.superiormasters.tribe.testing"
        : "com.superiormasters.tribe",
      googleServicesFile: iosFirebase,
    },

    android: {
      ...base.android,
      package: isTesting
        ? "com.superiormasters.tribe.testing"
        : "com.superiormasters.tribe",
      googleServicesFile: androidFirebase,
    },

    extra: {
      ...base.extra,
      eas: {
        ...base.extra?.eas,
        projectId: isTesting
          ? TESTING_PROJECT_ID
          : PRODUCTION_PROJECT_ID,
      },
    },
  };
};
