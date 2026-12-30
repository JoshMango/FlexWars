const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const { createServer } = require("./serve-web.cjs");
const { once } = require("node:events");
async function run() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const b = await chromium.launch({
    channel: process.env.BROWSER || "chrome",
    args: [
      "--enable-unsafe-swiftshader",
      "--autoplay-policy=user-gesture-required",
    ],
  });
  try {
    const p = await b.newPage({
      serviceWorkers: "block",
      viewport: { width: 360, height: 740 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(15000);
    // Observe actual playback, including detached media elements created by Expo.
    await p.addInitScript(() => {
      window.cues = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.addEventListener(
          "playing",
          () => window.cues.push(this.currentSrc),
          { once: true },
        );
        return play.call(this);
      };
    });
    const by = (name) => p.getByLabel(name, { exact: true });
    const tap = (name) => by(name).click();
    await p.goto("http://127.0.0.1:" + server.address().port);
    await tap("Replay entrance");
    await p.waitForFunction(() =>
      window.cues.some((u) => u.includes("/splash.")),
    );
    await tap("Start tutorial");
    await p.waitForFunction(() =>
      window.cues.some((u) => u.includes("/swoop.")),
    );
    await tap("Skip tutorial");
    await tap("Battle menu");
    await tap("Settings");
    for (const key of ["Dark mode", "mute", "reduced", "lite"]) await tap(key);
    await p.reload();
    await tap("Battle menu");
    await tap("Play tutorial");
    await by("Enable sound").waitFor();
    assert.equal(await by("Replay entrance").count(), 0);
    assert.equal(await p.locator("canvas").count(), 0);
    await p.screenshot({ path: "test-results/opening-quiet.png" });
    await tap("Start tutorial");
    await tap("Basic Attack · 3 damage");
    await tap("Colors");
    await tap("Blue + yellow");
    await tap("Orange");
    await tap("Pink");
    await tap("Basic Attack · 6 damage");
    await by("Explore catalog").waitFor();
    assert.deepEqual(await p.evaluate(() => window.cues), []);
    assert.deepEqual(errors, []);
    console.log(
      "PASS logo and flight audio playback, dark title, silent reduced-motion lightweight tour",
    );
  } finally {
    await b.close();
    server.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
