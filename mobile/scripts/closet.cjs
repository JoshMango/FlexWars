const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const { createServer } = require("./serve-web.cjs");
const { once } = require("node:events");
async function test() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    });
    const get = (k) => p.getByLabel(k, { exact: true });
    const tap = async (k) => get(k).click();
    const snap = async (k) => {
      await p.waitForTimeout(
        k.startsWith("opening") || k === "welcome" ? 1480 : 850,
      );
      await p.screenshot({ path: "test-results/" + k + ".png" });
    };
    const state = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("flexwars.v1")));
    await p.goto("http://127.0.0.1:" + server.address().port);
    await get("Skip tutorial").waitFor();
    await get("Start tutorial").waitFor();
    await snap("welcome");
    await tap("Replay entrance");
    await tap("Mute sound");
    await get("Enable sound").waitFor();
    assert.equal((await state()).settings.mute, true);
    await tap("Enable sound");
    await p.setViewportSize({ width: 320, height: 568 });
    await snap("opening-small");
    await p.setViewportSize({ width: 1440, height: 900 });
    await snap("opening-wide");
    await p.setViewportSize({ width: 812, height: 375 });
    await snap("opening-landscape");
    await p.setViewportSize({ width: 390, height: 844 });
    await tap("Start tutorial");
    await snap("opening-ring");
    await tap("Basic Attack · 3 damage");
    await tap("Skip");
    await snap("opening-topic");
    await tap("Trivia");
    await snap("opening-question");
    await tap("A frog");
    await tap("A bee");
    await tap("Mars");
    await tap("Three");
    assert.equal((await state()).gold, 15);
    await p.reload();
    await tap("Resume tutorial");
    await snap("opening-rematch");
    await tap("Basic Attack · 6 damage");
    await tap("Skip");
    await snap("opening-win");
    await tap("Explore catalog");
    await get("Berry Bounce").waitFor();
    assert.equal((await state()).xp, 30);
    assert.equal((await state()).gold, 15);
    await snap("closet");
    await tap("Moon Mallow");
    await snap("mallow");
    await tap("Berry Bounce");
    await snap("berry");
    await tap("Mint Circuit");
    assert.equal((await state()).fighter.form, "Chibi");
    await tap("Buy · 15 gold");
    assert.equal((await state()).gold, 0);
    await tap("Head");
    await tap("Berry bow");
    await tap("Berry bow");
    assert.equal((await state()).fighter.outfit.Head, undefined);
    await tap("Moon halo");
    await tap("Body");
    for (const k of [
      "Chibi",
      "Animal",
      "Short boy",
      "Short girl",
      "Medium boy",
      "Medium girl",
      "Tall boy",
      "Tall girl",
    ]) {
      await tap(k);
      assert.equal((await state()).fighter.form, k);
    }
    await snap("tall");
    await p.setViewportSize({ width: 1280, height: 800 });
    await snap("desktop-catalog");
    await p.setViewportSize({ width: 390, height: 844 });
    await tap("Done");
    await tap("Battle");
    await snap("newbattle");
    const pad = await get("Drag to orbit").boundingBox();
    await p.mouse.move(145, pad.y + pad.height / 2);
    await p.mouse.down();
    await p.mouse.move(224, pad.y + pad.height / 2 + 47, { steps: 12 });
    await p.mouse.up();
    await snap("orbit");
    await tap("Reset camera");
    await tap("Skill");
    await tap("Skip");
    await tap("Basic Attack");
    await tap("Skip");
    await tap("Ultimate");
    await snap("burst");
    await tap("Skip");
    await get("Rematch").waitFor();
    assert.equal((await state()).matches[0].player.outfit.Head, 1);
    await p.reload();
    await get("Start tutorial").waitFor();
    await snap("opening-tall");
    await tap("Skip tutorial");
    await tap("Train");
    await tap("Power practice");
    await tap("Basic Attack · 6 damage");
    await tap("Skip");
    await tap("Back to Train");
    assert.equal((await state()).receipts.length, 1);
    assert.deepEqual(errors, []);
    console.log(
      "PASS tutorial, body selection, try-on, purchase, gear, orbit, battle, reload and practice",
    );
  } finally {
    await b.close();
    server.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
