const { chromium } = require("@playwright/test");
const { createServer } = require("./serve-web.cjs");
const { once } = require("node:events");
const assert = require("node:assert/strict");
const { tasks } = require("../src/training/sets.ts");
async function main() {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const p = await browser.newPage({
      viewport: { width: 375, height: 812 },
      serviceWorkers: "block",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    const label = (k) =>
        k.startsWith("Buzz ")
          ? p.getByLabel(new RegExp("^" + k + " · "))
          : p.getByLabel(k, { exact: true }),
      tap = (k) => label(k).click();
    const save = () => p.evaluate(() => localStorage.getItem("flexwars.v1"));
    await p.goto("http://127.0.0.1:" + server.address().port);
    await tap("Skip tutorial");
    await tap("Clash");
    const before = await save();
    await tap("Start clash");
    const candidates = Array.from(
      { length: 48 },
      (_, i) => tasks("Quick", i)[0],
    );

    let index = -1;
    for (let n = 0; n < 4; n++) {
      await label("Buzz 3").waitFor();
      const box = await label("Buzz 3").boundingBox();
      const view = p.viewportSize();
      assert(
        box.y + box.height <= view.height && box.x + box.width <= view.width,
        "answers fit viewport",
      );
      if (!n) {
        const body = await p.locator("body").innerText();
        index = candidates.findIndex((t) => body.includes(t.prompt));
        assert(index >= 0);
        await p.screenshot({ path: "test-results/clash-light.png" });
      }
      const task = tasks("Quick", index + n)[n % 3];
      if (n === 1) {
        await tap("Buzz " + (1 + ((task.answer + 1) % 3)));
        await p.getByText(/Answer locked/).waitFor();
        await p.getByText("Vesper strikes", { exact: true }).waitFor();
      } else await tap("Buzz " + (task.answer + 1));
      await tap("Skip");
      if (n < 3) await tap("Next round");
    }
    await p.getByText("Victory", { exact: true }).waitFor();
    assert.equal(await save(), before);
    await tap("Play again");
    await label("Buzz 3").waitFor();
    await tap("Settings");
    await tap("Dark mode");
    await tap("Battle");
    await tap("Clash");
    await p.setViewportSize({ width: 1280, height: 800 });
    await tap("Start clash");
    await label("Buzz 3").waitFor();
    await p.waitForTimeout(550);
    await p.screenshot({ path: "test-results/clash-dark.png" });
    await label("Bot HP 3").waitFor();
    await p.getByText("Vesper strikes", { exact: true }).waitFor();
    await tap("Skip");
    await tap("Bot");
    await label("Skill").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS Clash 375px and desktop, speed strikes, miss lockout, bot hit, KO, rematch, no save writes",
    );
  } finally {
    await browser.close();
    server.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
