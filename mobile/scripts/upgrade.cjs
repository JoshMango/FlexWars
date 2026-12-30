const { chromium } = require("@playwright/test");
const http = require("node:http");
const { once } = require("node:events");
const assert = require("node:assert/strict");
const { createServer } = require("./serve-web.cjs");

// Simulate the previous worker, which served old HTML even for /?version=...
async function run() {
  const app = createServer();
  let old = true;
  const server = http
    .createServer((req, res) => {
      if (!old) return app.emit("request", req, res);
      if (req.url === "/sw.js") {
        res.writeHead(200, { "Content-Type": "text/javascript" });
        return res.end(`self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()))
      self.addEventListener("fetch",e=>{
        if(new URL(e.request.url).pathname==="/")e.respondWith(new Response("Previous game",{headers:{"Content-Type":"text/html"}}))
      })`);
      }
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end('<script>navigator.serviceWorker.register("/sw.js")</script>');
    })
    .listen(0, "127.0.0.1");
  await once(server, "listening");
  const root = "http://127.0.0.1:" + server.address().port + "/";
  const browser = await chromium.launch({
    channel: process.env.BROWSER || "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const first = await ctx.newPage();
    await first.goto(root);
    await first.waitForFunction(() => !!navigator.serviceWorker.controller);
    const stale = await ctx.newPage();
    await stale.goto(root + "?reload=1");
    await stale.getByText("Previous game").waitFor();
    old = false;
    const p = await ctx.newPage();
    p.setDefaultTimeout(12000);
    const byName = (name) => p.getByLabel(name, { exact: true });
    const click = (name) => byName(name).click();
    const state = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("flexwars.v1")));
    await p.goto(root + "play.html?view=catalog");
    await click("Skip tutorial");
    await byName("Moon Mallow").waitFor();
    await p.waitForFunction(async () =>
      (await caches.keys()).some((k) => k.startsWith("flexwars-")),
    );
    await p.evaluate(() =>
      navigator.serviceWorker.getRegistration().then((r) => r.update()),
    );
    await p.waitForFunction(async () => {
      const r = await navigator.serviceWorker.getRegistration();
      return !r.installing && !r.waiting;
    });
    await p.goto(root);
    await click("Skip tutorial");
    await click("Skill");
    await click("Skip");
    const before = await state();
    assert.equal(before.battle.log.length, 1);
    await click("Catalog");
    await click("Done");
    await click("Battle");
    await click("Battle menu");
    await click("Play tutorial");
    await click("Start tutorial");
    await click("Basic Attack · 3 damage");
    await click("Skip");
    for (const a of [
      "Trivia",
      "A bee",
      "Mars",
      "Three",
      "Basic Attack · 6 damage",
      "Skip",
      "Explore catalog",
    ])
      await click(a);
    await byName("Berry Bounce").waitFor();
    assert.deepEqual(await state(), before);
    await ctx.setOffline(true);
    await p.goto(root + "play.html?view=social");
    await click("Skip tutorial");
    await byName("Paste defense").waitFor();
    await p.goto(root + "play.html?view=battle");
    await click("Skip tutorial");
    await byName("Basic Attack").waitFor();
    assert.deepEqual(await state(), before);
    console.log(
      "PASS upgrade with two older tabs, replay with unchanged save, offline direct links",
    );
  } finally {
    await browser.close();
    server.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
