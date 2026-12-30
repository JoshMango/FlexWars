const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { directory } = require("./social.cjs");
const { createServer } = require("./serve-web.cjs");
async function test() {
  const accounts = directory(":memory:"),
    server = createServer(accounts).listen(0, "127.0.0.1");
  await once(server, "listening");
  const root = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  let p;
  const errors = [];
  const page = async (url) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    p = await context.newPage();
    p.setDefaultTimeout(15500);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.goto(url);
  };
  const get = (k) => p.getByLabel(k, { exact: true }),
    click = (k) => get(k).click();
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("flexwars.v1")));
  const snap = async (k) => {
    await p.waitForTimeout(1150);
    await p.screenshot({ path: "test-results/pip-" + k + ".png" });
  };
  const share = async () => {
    await click("Share challenge");
    await p.waitForTimeout(1400);
    await click("Create challenge link");
    return get("Challenge link").inputValue();
  };
  const turn = async (k) => {
    await click(k);
    await click("Skip");
  };
  try {
    await page(root);
    await click("Skip tutorial");
    await click("Shop");
    await click("Berry Bounce");
    await snap("shop");
    await click("Done");
    await snap("battle");
    const link = await share();
    assert.match(link, /\/c\/[0-9a-f]{32}$/);
    await snap("share");
    await get("Save Instagram card").waitFor();
    const card = await fetch(link.replace("/c/", "/cards/") + ".png");
    assert.equal(card.status, 200);
    require("node:fs").writeFileSync(
      "test-results/pip-card.png",
      Buffer.from(await card.arrayBuffer()),
    );
    assert.match(await (await fetch(link)).text(), /Can you beat Pip/);
    await click("Shop");

    const snapshot = (
      await (await fetch(link.replace("/c/", "/invites/"))).json()
    ).snapshot;
    const forged = await fetch(root + "/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snapshot: { ...snapshot, build: { level: 80 } } }),
    });
    assert.equal(forged.status, 400);
    await click("Moon Mallow");
    await click("Done");
    const other = await share();
    assert.notEqual(other, link);
    await p.goto(link);
    await p.getByText(/own challenge/).waitFor();
    await p.close();
    await page(link);
    await get("Play as guest").waitFor();
    await snap("invite");
    assert.equal(await get("Skip tutorial").count(), 0);
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.reload();
    await get("Play as guest").waitFor();
    await p.context().setOffline(true);
    await p.reload();
    await p.getByText(/Cached defense/).waitFor();
    await p.context().setOffline(false);
    await p.reload();
    await click("Sign in as guest");
    await click("Back to challenge");
    await click("Play as guest");
    await turn("Skill");
    await p.goto(other);
    await click("Resume previous game");
    await p.reload();
    await get("Basic Attack").waitFor();
    assert.equal((await state()).battle.log.length, 1);
    await turn("Basic Attack");
    await turn("Ultimate");
    await get("Train for a rematch").waitFor();
    await snap("first");
    const first = await state();
    assert.equal(first.matches[0].log[2].result, "Draw");
    assert.equal(first.battle.enemy.fighter.outfit.Head, 0);
    await click("Train for a rematch");
    await click("A frog");
    await click("A bee");
    await p.reload();
    await click("Mars");
    await click("Three");
    await p.reload();
    await get("Level up · 30 Points").waitFor();
    await snap("upgrade");
    assert.equal((await state()).points, 30);
    const twin = await p.context().newPage();
    await twin.goto(root);
    const upgrade = twin.getByLabel("Level up · 30 Points", { exact: true });
    await upgrade.waitFor();
    await Promise.all([
      upgrade.evaluate((e) => e.click()),
      get("Level up · 30 Points").evaluate((e) => e.click()),
    ]);
    await twin.close();
    await p.reload();
    await get("Skill").waitFor();
    await snap("rematch");
    const second = await state();
    assert.deepEqual(first.battle.enemy, second.battle.enemy);
    assert.equal(second.points, 0);
    assert.equal(second.level, 2);
    for (const k of ["Skill", "Basic Attack", "Ultimate"]) await turn(k);
    await get("Design my Pip").waitFor();
    await snap("second");
    assert.equal((await state()).matches[0].log[2].result, "Victory");
    await click("Design my Pip");
    await p.reload();
    await click("Tide Scout");
    await click("Done");
    await get("Train again").waitFor();
    const own = await share();
    assert.notEqual(own, link);
    const data = await (await fetch(own.replace("/c/", "/invites/"))).json();
    assert.equal(data.snapshot.build.level, 2);
    assert.equal(
      JSON.parse(decodeURIComponent(data.snapshot.card.slice(4))).fighter.outfit
        .Head,
      2,
    );
    await click("Revoke link");
    await get("Create challenge link").waitFor();
    assert.equal((await fetch(own.replace("/c/", "/invites/"))).status, 410);
    await p.goto(link);
    await click("Play as guest");
    await get("Skill").waitFor();
    assert.equal((await state()).journey, undefined);
    assert.equal((await state()).receipts.length, 1);
    await p.goto(root + "/c/bad");
    await p.getByText("Invalid challenge link.").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS frozen defense, two guests, reloads, draw, training, upgrade, victory, new outfit and revoked link",
    );
  } catch (e) {
    console.log(await p?.locator("body").innerText());
    throw e;
  } finally {
    await browser.close();
    server.close();
    accounts.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
