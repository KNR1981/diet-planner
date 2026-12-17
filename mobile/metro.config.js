// Metro also reads the website's shared code (../lib), photo list (../data) and food photos (../public/food),
// so the phone app and the website use the same calorie maths, recipes and pictures.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);
config.watchFolders = ["../lib", "../data", "../public/food"].map((p) => path.resolve(__dirname, p));
// Files in those folders resolve packages (react-native's asset registry, for the photos) from this app.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];

module.exports = config;