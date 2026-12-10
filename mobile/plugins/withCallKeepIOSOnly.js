const {
  withInfoPlist,
  withXcodeProject,
  IOSConfig,
} = require("@expo/config-plugins");

function unquote(value) {
  if (value) {
    return value.replace(/^"(.*)"$/, "$1");
  }
}

function ensureCallKeepHeaderSearchPath(project) {
  const headerSearchPath =
    '"$(SRCROOT)/../node_modules/react-native-callkeep/ios/RNCallKeep"';

  const configurations = project.pbxXCBuildConfigurationSection();

  for (const key of Object.keys(configurations)) {
    if (key.endsWith("_comment")) continue;

    const configuration = configurations[key];
    const settings = configuration.buildSettings;

    if (
      unquote(settings.PRODUCT_NAME) !== project.productName
    ) {
      continue;
    }

    if (!settings.HEADER_SEARCH_PATHS) {
      settings.HEADER_SEARCH_PATHS = ['"$(inherited)"'];
    }

    if (!settings.HEADER_SEARCH_PATHS.includes(headerSearchPath)) {
      settings.HEADER_SEARCH_PATHS.push(headerSearchPath);
    }
  }
}

function withCallKeepIOSOnly(config) {
  // Preserve iOS VoIP background support.
  config = withInfoPlist(config, (config) => {
    if (!Array.isArray(config.modResults.UIBackgroundModes)) {
      config.modResults.UIBackgroundModes = [];
    }

    if (!config.modResults.UIBackgroundModes.includes("voip")) {
      config.modResults.UIBackgroundModes.push("voip");
    }

    return config;
  });

  // Preserve CallKeep's iOS Xcode configuration.
  config = withXcodeProject(config, (config) => {
    const project = config.modResults;

    ensureCallKeepHeaderSearchPath(project);

    const target = IOSConfig.XcodeUtils.getApplicationNativeTarget({
      project,
      projectName: config.modRequest.projectName,
    });

    project.addFramework("Intents.framework", {
      target: target.uuid,
      weak: true,
    });

    project.addFramework("CallKit.framework", {
      target: target.uuid,
    });

    return config;
  });

  return config;
}

module.exports = withCallKeepIOSOnly;
