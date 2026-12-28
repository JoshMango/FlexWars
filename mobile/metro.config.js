const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");
const config = getDefaultConfig(__dirname);
// Resolve both Fiber's require and our imports to the same small ES modules.
// Hermes miscompiled SingleUniform in Three's monolithic CJS build.
const three = path.resolve(
  path.dirname(require.resolve("three")),
  "../src/Three.js",
);
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === "three" && platform !== "web")
    return { type: "sourceFile", filePath: three };
  return context.resolveRequest(context, name, platform);
};
module.exports = config;
