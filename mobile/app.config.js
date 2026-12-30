// Enable OS-level HTTPS routing only when building for an owned host.
module.exports = ({ config }) => {
  const url = process.env.EXPO_PUBLIC_GAME_URL;
  if (!url) return config;
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.origin !== url.replace(/\/$/, ""))
    throw Error("EXPO_PUBLIC_GAME_URL must be an HTTPS origin");
  const host = parsed.hostname;
  return {
    ...config,
    android: {
      ...config.android,
      intentFilters: [
        {
          action: "VIEW",
          autoVerify: true,
          data: [{ scheme: "https", host, pathPrefix: "/c/" }],
          category: ["BROWSABLE", "DEFAULT"],
        },
      ],
    },
    ios: { ...config.ios, associatedDomains: ["applinks:" + host] },
  };
};
