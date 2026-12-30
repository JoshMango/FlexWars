const { chromium } = require("@playwright/test");
const path = require("node:path");
const assert = require("node:assert/strict");
const fs = require("node:fs");
async function main() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER || "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (e) => {
      console.error(e);
      errors.push(e);
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.error(m.text());
    });
    const dir = path.resolve("dist");
    await page.route("**/*", (r) => {
      const u = new URL(r.request().url());
      const file = path.resolve(
        dir,
        "." +
          decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname),
      );
      if (
        u.host !== "localhost" ||
        !file.startsWith(dir + path.sep) ||
        !fs.existsSync(file)
      )
        return r.abort();
      return r.fulfill({ path: file });
    });
    const snap = async (name) => {
      await page.waitForTimeout(700);
      const folder = process.argv.includes("--evidence")
        ? "../evidence/"
        : "test-results/";
      await page.screenshot({ path: folder + name + ".png" });
    };
    const state = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("flexwars.v1")));
    const click = async (name) => {
      const menu = page.getByLabel("Battle menu", { exact: true });
      if (
        (name === "Settings" || name === "Fight record") &&
        (await menu.isVisible())
      )
        await menu.click();
      await page.getByLabel(name, { exact: true }).click({ timeout: 9000 });
    };
    const text = async (name) =>
      page.getByText(name, { exact: true }).first().click({ timeout: 9000 });
    const ready = async () => {
      await page
        .getByLabel("Skill", { exact: true })
        .waitFor({ timeout: 15000 });
      await page.waitForTimeout(900);
    };
    await page.goto("http://localhost/");
    await click("Skip tutorial");
    await ready();
    assert.equal((await state()).settings.light, true);
    await snap("light-battle-web");
    assert.equal(await page.locator("canvas").count(), 1);
    if (process.argv.includes("--inspect")) return;
    for (const [width, height] of [
      [390, 844],
      [812, 375],
      [360, 640],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(
        () => {
          const r = document.querySelector("canvas")?.getBoundingClientRect();
          return r && r.width === innerWidth && r.height === innerHeight;
        },
        undefined,
        { timeout: 6000 },
      );
      for (const name of ["Skill", "Basic Attack", "Ultimate", "Battle menu"]) {
        const box = await page.getByLabel(name, { exact: true }).boundingBox();
        assert(
          box &&
            box.y >= 0 &&
            box.y + box.height <= height &&
            box.width >= 44 &&
            box.height >= 44,
          name + " on " + width,
        );
      }
      if (width === 812) await snap("landscape-web");
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await click("Battle menu");
    await snap("menu-web");
    await click("Resume");
    await click("Settings");
    await click("Dark mode");
    await click("Close");
    await page.reload();
    await click("Skip tutorial");
    await ready();
    assert.equal((await state()).settings.light, false);
    await snap("battle-web");
    await click("Settings");
    await click("Light mode");
    await click("Close");
    await click("Train");
    await snap("light-train-web");
    await click("Create");
    await snap("light-create-web");
    await click("Settings");
    await click("Dark mode");
    await click("Close");
    await page.reload();
    await click("Skip tutorial");
    await ready();
    assert.equal((await state()).settings.light, false);
    async function quick() {
      await click("Train");
      await snap("train-web");
      await click("Quick");
      for (let i = 0; i < 3; i++) {
        const t = (await state()).train;
        await click(t.items[i].options[t.items[i].answer]);
        await click(i === 2 ? "Finish set" : "Next task");
      }
      assert.equal((await state()).xp, 30);
      assert.equal((await state()).gold, 15);
      await click("Battle");
    }
    async function win(skip) {
      for (const move of ["Skill", "Basic Attack", "Ultimate"]) {
        await click(move);
        if (skip) await click("Skip");
      }
      await page.getByLabel("Rematch").waitFor({ timeout: 18000 });
      assert.equal((await state()).matches[0].log[2].result, "Victory");
    }
    await win(true);
    await snap("victory-web");
    await quick();
    await click("Create");
    await click("Wear crown");
    await click("Buy Solar shades · 15 gold");
    assert.equal((await state()).gold, 0);
    assert.equal((await state()).fighter.shades, true);
    await click("coat 3");
    await page.getByLabel("Fighter name").fill("Kiwi");
    await page.getByLabel("Ultimate name").fill("Monsoon");
    await text("Nova");
    await click("color 2");
    await page.getByText("FIGHTER LAB").scrollIntoViewIfNeeded();
    await click("Preview Ultimate");
    await snap("ultimate-web");
    await click("Skip");
    await page.getByText("FIGHTER LAB").scrollIntoViewIfNeeded();
    await snap("create-web");
    await page.reload();
    await click("Skip tutorial");
    await click("Rematch");
    await ready();
    await click("Toggle double speed");
    await win(false);
    assert.equal((await state()).matches[0].player.signature, "Monsoon");
    assert.equal((await state()).matches[0].player.crown, true);
    await click("Replay");
    await click("Skip");
    assert.equal((await state()).matches.length, 2);
    await click("Settings");
    await click("reduced");
    await click("mute");
    await click("Close");
    await click("Rematch");
    await win(false);
    const s = await state();
    assert.equal(s.matches.filter((m) => m.earned).length, 1);
    assert.deepEqual(s.matches[0].log, s.matches[2].log);
    assert.deepEqual(s.matches[1].log, s.matches[2].log);
    assert.equal(s.receipts.length, 1);
    assert.equal(s.gold, 0);
    assert.equal(s.fighter.name, "Kiwi");
    assert.equal(s.fighter.effect, "Nova");
    assert.equal(s.fighter.coat, 2);
    assert.equal(s.fighter.color, 1);
    assert.equal(s.fighter.shades, true);
    await click("Settings");
    await click("lite");
    await click("Close");
    await click("Rematch");
    await page.setViewportSize({ width: 360, height: 640 });
    assert.equal(await page.locator("canvas").count(), 0);
    await click("Basic Attack");
    await click("Basic Attack");
    await click("Ultimate");
    assert.equal((await state()).matches[0].log[2].result, "Draw");
    await click("Rematch");
    for (let i = 0; i < 3; i++) await click("Basic Attack");
    assert.equal((await state()).matches[0].log[2].result, "Defeat");
    await page.setViewportSize({ width: 390, height: 844 });
    await click("Fight record");
    await click("Save defense");
    const code = await page.getByLabel("Defense code").inputValue();
    await page.getByLabel("Friend code").fill(code);
    await click("Fight Kiwi");
    await click("Basic Attack");
    await click("Basic Attack");
    await click("Ultimate");
    assert.equal((await state()).matches[0].mode, "local defense");
    const reply = await page.getByLabel("Return code").inputValue();
    await click("Fight record");
    await page.getByLabel("Friend code").fill(reply);
    await click("Save defense replay");
    assert.equal((await state()).inbox.length, 1);
    await click("Close replay");
    await page.reload();
    await click("Skip tutorial");
    await page.getByLabel("Battle menu", { exact: true }).waitFor();
    await click("Fight record");
    await click("Defense replay against Kiwi");
    await snap("defense-web");
    assert.equal((await state()).inbox[0].match.log[2].result, "Victory");
    assert.equal((await state()).matches.length, 6);
    assert.equal((await state()).gold, 0);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await click("Skip tutorial");
    await quick();
    await win(false);
    assert.equal((await state()).crown, true);
    assert.deepEqual((await state()).matches[0].log, s.matches[2].log);
    await click("Train");
    for (const mode of ["Memory", "Chill"]) {
      await click(mode);
      for (let i = 0; i < 3; i++) {
        if (mode === "Memory") await click("Hide code");
        const task = (await state()).train.items[i];
        await click(
          mode === "Chill" ? "Tile " + (task.answer + 1) : task.flash,
        );
        await click(i === 2 ? "Finish set" : "Next task");
      }
    }
    assert.equal((await state()).xp, 90);
    await click("Quick");
    const first = (await state()).train.items[0];
    await click(first.options[(first.answer + 1) % 3]);
    assert.equal((await state()).train.score, 0);
    await page.reload();
    await click("Skip tutorial");
    await click("Train");
    await click("Next task");
    assert.equal((await state()).train.index, 1);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: battle first, training first, all playback modes, studio, defense, restart and all sets",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
