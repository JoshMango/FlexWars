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
  const errors = [];
  async function player(url, width = 1360, height = 850) {
    const p = await browser.newPage({
      viewport: { width, height },
      serviceWorkers: "block",
    });
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(14500);
    const get = (k) => p.getByLabel(k, { exact: true });
    const tap = (k) => get(k).click();
    const snap = async (k) => {
      await p.waitForTimeout(1150);
      await p.screenshot({ path: "test-results/web-" + k + ".png" });
    };
    await p.goto(url);
    return { get, tap, snap, p };
  }
  try {
    const a = await player(root);
    const { get, tap, p, snap } = a;
    await tap("Skip tutorial");
    const position = async (k) => {
      const b = await get(k).boundingBox();
      return [b.x, b.y, b.width, b.height];
    };
    const anchor = await position("Friends");
    await tap("Friends");
    assert.deepEqual(await position("Friends"), anchor);
    await tap("Public");
    assert.deepEqual(await position("Friends"), anchor);
    await tap("Back");
    await p.getByText("Battle friends", { exact: true }).waitFor();
    await tap("Bot");
    await tap("Bot");
    await tap("Practice · Lv 1");
    await tap("Skill");
    await tap("Skip");
    await tap("My Pip");
    await get("Fighter name").fill("Mira");
    await tap("Shop");
    const place = await position("Items");
    await get("Search catalog").fill("berry");
    assert.equal(await get("Tide Scout").count(), 0);
    await tap("Berry Bounce");
    await snap("catalog");
    await tap("Items");
    assert.deepEqual(await position("Items"), place);
    await snap("items");
    await get("Search items").fill("guard");
    assert.equal(await get("Buy Pear heart · 20 Points").count(), 0);
    await get("Buy Shell guard · 15 Points").waitFor();
    await tap("Clear search");
    await tap("Done");
    await p.getByText("Mira", { exact: true }).waitFor();
    await snap("arena");
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("flexwars.v1")).battle.log.length,
      ),
      1,
    );
    const rail = p.locator("nav");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await rail.evaluate((el) => {
      el.addEventListener("transitionend", (e) => {
        if (e.target === el && e.propertyName === "margin-left")
          el.dataset.slides = String(Number(el.dataset.slides || 0) + 1);
      });
    });
    await tap("Main menu");
    await p.waitForSelector('nav[data-slides="1"]', { state: "attached" });
    assert.equal(
      await rail.evaluate((el) => el.getBoundingClientRect().right),
      0,
    );
    assert.equal(await p.getByRole("tab", { name: "Shop" }).count(), 0);
    await tap("Main menu");
    await p.waitForSelector('nav[data-slides="2"]', { state: "attached" });
    assert.equal((await rail.boundingBox()).x, 0);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await tap("Main menu");
    assert.equal(
      await rail.evaluate((el) => getComputedStyle(el).transitionDuration),
      "0s",
    );
    await tap("Main menu");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await tap("Share challenge");
    await tap("Create challenge link");
    const link = await get("Challenge link").inputValue();
    const b = await player(link, 390, 844);
    const delivered = b.p.waitForResponse((r) =>
      r.url().endsWith("/invites/report"),
    );
    await b.tap("Play as guest");
    for (const move of ["Skill", "Basic Attack", "Ultimate"]) {
      await b.tap(move);
      await b.tap("Skip");
    }
    const report = await delivered;
    assert.equal(report.status(), 200);
    await b.tap("Log");
    await b.tap("Attack Log");
    await b.get("Replay attack against Mira").waitFor();
    await b.snap("attack");
    await tap("Log");
    await get("Replay defense against Pip").waitFor();
    await snap("defense");
    const results = async (links) =>
      (
        await (
          await fetch(root + "/invites/history", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ links }),
          })
        ).json()
      ).records;
    assert.equal(
      (await results([{ id: link.split("/").pop(), secret: "wrong" }])).length,
      0,
    );
    const owned = await p.evaluate(
      () => JSON.parse(localStorage.getItem("flexwars.v1")).shared,
    );
    assert.equal((await results([owned])).length, 1);
    await tap("Replay defense against Pip");
    await get("Close replay").waitFor();
    await tap("Close replay");
    await get("Replay defense against Pip").waitFor();
    await tap("Sign in/register");
    await get("Username").fill("Mi");
    await get("Password").fill("1234567");
    await tap("Create account");
    await p.getByText("Use at least 3 characters for your username.").waitFor();
    await get("Username").fill("7-M");
    await tap("Create account");
    await p.getByText("Use at least 8 characters for your password.").waitFor();
    await get("Password").fill("12345678");
    await tap("Create account");
    await get("Profile · 7-M").waitFor();
    await tap("Battle");
    await snap("profile");
    await tap("Profile · 7-M");
    await tap("Sign out");
    await get("Sign in/register").waitFor();
    await p.setViewportSize({ width: 320, height: 568 });
    await tap("Shop");
    await snap("small");
    await tap("Items");
    await snap("small-items");
    await tap("Done");
    await snap("small-battle");
    assert.deepEqual(errors, []);
    console.log(
      "PASS fixed navigation, wardrobe in active bot match, search, authenticated portrait, opposing logs, guest history access and replay",
    );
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
