const path = require("path");
const os = require("os");

const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const { FileStore } = require("metro-cache");

const config = getDefaultConfig(__dirname);

// Keep Metro's transformation cache permanently in Termux home.
config.cacheStores = [
  new FileStore({
    root: path.join(os.homedir(), ".metro-cache-tribe"),
  }),
];

// Keep the file-system map cache outside temporary storage.
config.fileMapCacheDirectory = path.join(
  os.homedir(),
  ".metro-file-map"
);

// Limit worker count for stable operation on Android.
config.maxWorkers = 2;

// Preserve existing project exclusions.
config.resolver.blockList = [
  /node_modules\/firebase\/.*compat\/.*/,
  /node_modules\/firebase\/messaging\/sw\/.*/,
  /node_modules\/@firebase\/firestore\/dist\/firestore\/src\/platform\/browser\/.*/,
  /node_modules\/.*\/(test|tests|__tests__|fixtures|examples|coverage)\/.*/,
  /node_modules\/react-native\/ReactCommon\/.*\/tests\/.*/,
];

module.exports = withNativeWind(config, {
  input: "./styles/global.css",
});
