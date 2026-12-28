// Render the original vector mark once. PNGs are committed for offline builds.
const { chromium } = require("@playwright/test");
const path = require("node:path");
(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER || "chrome",
  });
  try {
    const page = await browser.newPage();
    const src = require("node:url").pathToFileURL(
      path.resolve("web/pip.svg"),
    ).href;
    await page.goto(src);
    for (const size of [192, 512]) {
      await page.setViewportSize({ width: size, height: size });
      await page.screenshot({ path: "web/pip-" + size + ".png" });
    }
  } finally {
    await browser.close();
  }
})();
