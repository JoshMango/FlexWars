const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { once } = require("node:events");
const { createServer } = require("./serve-web.cjs");

async function run() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port + "/";
  const context = await chromium.launchPersistentContext("", {
    viewport: { width: 1440, height: 900 },
    channel: process.env.BROWSER || "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const errors = [];
  const folder = process.argv.includes("--evidence")
    ? "../evidence"
    : "test-results";
  try {
    context.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
    let page = await context.newPage();
    const click = (name) =>
      page.getByLabel(name, { exact: true }).click({ timeout: 9000 });
    const state = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("flexwars.v1")));
    const snap = async (name) => {
      await page.waitForTimeout(900);
      assert(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
      );
      await page.screenshot({ path: folder + "/" + name + ".png" });
    };
    await page.goto(url);
    await page.getByLabel("Start tutorial").waitFor();
    await click("Skip tutorial");
    await page.waitForFunction(
      () => !!navigator.serviceWorker.controller,
      undefined,
      { timeout: 12000 },
    );
    await page.getByLabel("Skill", { exact: true }).waitFor();
    assert.equal((await state()).settings.light, true);
    await snap("desktop-battle");
    const session = await context.newCDPSession(page);
    const manifest = await session.send("Page.getAppManifest");
    assert.equal(manifest.errors.length, 0, JSON.stringify(manifest.errors));
    const report = await session.send("Page.getInstallabilityErrors");
    assert.deepEqual(report.installabilityErrors, []);
    await click("Skill");
    await click("Skip");
    const before = await state();
    assert.equal(before.battle.log.length, 1);
    await context.setOffline(true);
    // Stop the server too. The second tab has never seen this site.
    await new Promise((resolve) => server.close(resolve));
    await page.close();
    page = await context.newPage();
    const response = await page.goto(url);
    assert(response.fromServiceWorker());
    await click("Skip tutorial");
    await page.getByLabel("Basic Attack", { exact: true }).first().waitFor();
    assert.deepEqual(await state(), before);
    const media = await page.evaluate(async () => {
      const cache = await caches.open(
        (await caches.keys()).find((k) => k.startsWith("flexwars-")),
      );
      const paths = (await cache.keys()).map((r) => r.url);
      const wav = paths.find((p) => p.endsWith(".wav"));
      const part = await fetch(wav, { headers: { range: "bytes=0-7" } });
      return [
        paths.filter((p) => p.endsWith(".ttf")).length,
        paths.filter((p) => p.endsWith(".wav")).length,
        part.status,
        (await part.arrayBuffer()).byteLength,
        document.fonts.check("18px title"),
      ];
    });
    assert.deepEqual(media, [3, 10, 206, 8, true]);
    await click("Basic Attack");
    await click("Skip");
    await click("Ultimate");
    await click("Skip");
    assert.equal((await state()).matches[0].log[2].result, "Victory");
    await click("Create");
    await click("Wear crown");
    await page.getByLabel("Fighter name").fill("Pippin");
    await snap("desktop-create");
    await click("Train");
    await snap("desktop-train");
    await click("Chill");
    for (let i = 0; i < 3; i++) {
      const t = (await state()).train;
      await click("Tile " + (1 + t.items[i].answer));
      await click(i === 2 ? "Finish set" : "Next task");
    }
    await click("Settings");
    await click("Light mode");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await click("Skip tutorial");
    await page.getByLabel("Rematch").waitFor();
    let profile = await state();
    assert.equal(profile.settings.light, true);
    assert.equal(profile.fighter.name, "Pippin");
    assert.equal(profile.xp, 30);
    assert.equal(profile.gold, 15);
    await click("Rematch");
    await snap("offline-phone");
    assert.equal(await page.locator("canvas").count(), 1);
    await page.setViewportSize({ width: 1024, height: 768 });
    await snap("tablet");
    assert.equal((await state()).battle.player.crown, true);
    console.log(
      "PASS: installability, offline cold reopen, range audio, fonts, duel, training, studio, theme and responsive layout",
    );
    await page.close();
    const portable = pathToFileURL(
      path.resolve("../builds/FlexWars.html"),
    ).href;
    page = await context.newPage();
    const requests = [];
    page.on("request", (req) => {
      if (/^https?:/.test(req.url())) requests.push(req.url());
    });
    await page.goto(portable);
    await click("Skip tutorial");
    await click("Skill");
    await click("Skip");
    await page.reload();
    await click("Skip tutorial");
    await page.getByLabel("Basic Attack", { exact: true }).first().waitFor();
    assert.equal((await state()).battle.log.length, 1);
    await click("Basic Attack");
    await click("Skip");
    await click("Ultimate");
    await click("Skip");
    assert.equal((await state()).crown, true);
    assert.deepEqual(requests, []);
    await page.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("Blocked");
        },
      }),
    );
    await page.reload();
    await page
      .getByText(/Browser storage is blocked/)
      .waitFor({ timeout: 6000 });
    await click("Skip tutorial");
    await click("Train");
    await click("Chill");
    await page.getByLabel("Tile 1").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS: portable file offline launch, saved round, victory and zero network requests",
    );
  } finally {
    await context.close();
    server.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
