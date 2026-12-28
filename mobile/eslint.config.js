const expo = require("eslint-config-expo/flat");
module.exports = [
  ...expo,
  {
    files: ["src/arena/Arena.tsx"],
    rules: {
      "react/no-unknown-property": [
        "error",
        { ignore: ["args", "position", "object", "intensity"] },
      ],
    },
  },
  { ignores: ["dist/**", "android/**", "ios/**", "test-results/**"] },
];
