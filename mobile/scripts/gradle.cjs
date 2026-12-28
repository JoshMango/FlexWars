// Gradle 9 removed IBM_SEMERU used by RN 0.85's Foojay 0.5 resolver.
const fs = require("node:fs");
const file = "node_modules/@react-native/gradle-plugin/settings.gradle.kts";
const source = fs.readFileSync(file, "utf8");
const patched = source.replace(
  'foojay-resolver-convention").version("0.5.0")',
  'foojay-resolver-convention").version("1.0.0")',
);
if (source !== patched) fs.writeFileSync(file, patched);
