const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createServer } = require("./serve-web.cjs");
async function test() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const get = (k) => page.getByLabel(k, { exact: true }),
    tap = (k) => get(k).click();
  const state = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("flexwars.v1")));
  try {
    await page.goto("http://127.0.0.1:" + server.address().port);
    await tap("Skip tutorial");
    await tap("Train");
    for (let set = 0; set < 9; set++) {
      await tap("Chill");
      for (let n = 0; n < 3; n++) {
        const q = (await state()).train.items[n];
        await tap("Tile " + (q.answer + 1));
        await tap(n === 2 ? "Finish set" : "Next task");
      }
    }
    assert.equal((await state()).points, 270);
    await tap("Shop");
    const names = [
      "Berry Bounce",
      "Moon Mallow",
      "Tide Scout",
      "Honey Bloom",
      "Mint Circuit",
      "Cloud Dancer",
      "Ember Finch",
      "Star Sorbet",
    ];
    for (const [i, name] of names.entries()) {
      await tap(name);
      if (i >= 4) await tap("Buy · " + [30, 30, 50, 60][i - 4] + " Points");
      const look = (await state()).fighter;
      assert.equal(look.form, "Pip");
      assert.deepEqual(Object.values(look.outfit), Array(6).fill(i));
      await page.waitForTimeout(650);
      await page.screenshot({
        path: "test-results/set-" + i + ".png",
        clip: { x: 12, y: 70, width: 365, height: 235 },
      });
    }
    await tap("Items");
    await tap("Buy Pear heart · 20 Points");
    await tap("Buy Shell guard · 15 Points");
    await tap("Buy Last light · 25 Points");
    await tap("Equip Pear heart");
    await tap("My Pip");
    await tap("Build");
    await get("Unequip Pear heart").waitFor();
    await tap("Level Up");
    await tap("Level up · 30 Points");
    await page.reload();
    await tap("Bot");
    await tap("Practice · Lv 2");
    await tap("Skill");
    await tap("Skip");
    const s = await state();
    assert.equal(s.lifetime, 270);
    assert.equal(s.points, 10);
    assert.equal(s.equipped, "heart");
    assert.equal(s.battle.log[0].before[0].hp, 15);
    assert.equal(s.battle.mode, "practice");
    assert.deepEqual(errors, []);
    console.log(
      "PASS nine training sets, all eight 3D bundles, three paid perks, switching builds and leveled bot practice",
    );
  } finally {
    await browser.close();
    server.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
