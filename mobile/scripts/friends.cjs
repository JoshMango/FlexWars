const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { directory } = require("./social.cjs");
const { createServer } = require("./serve-web.cjs");
async function run() {
  const accounts = directory(":memory:");
  const server = createServer(accounts).listen(0, "127.0.0.1");
  await once(server, "listening");
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const url = "http://127.0.0.1:" + server.address().port;
    const user = async (name) => {
      const p = await browser.newPage({
        serviceWorkers: "block",
        viewport: { width: 390, height: 844 },
      });
      p.setDefaultTimeout(12000);
      const field = (key) => p.getByLabel(key, { exact: true });
      const click = (k) => field(k).click();
      const login = async () => {
        await field("Username").fill(name);
        await field("Password").fill("only for tests 405!");
      };
      await p.goto(url);
      await click("Skip tutorial");
      await click("Social");
      await login();
      await click("Create account");
      const id = (await p.getByText(/^UID /).first().innerText()).split(" ")[1];
      return {
        p,
        click,
        login,
        id,
        search: async (q) => {
          await field("Username or UID").fill(q);
          await click("Search");
        },
      };
    };
    const a = await user("Sora"),
      b = await user("Lynx");
    await a.p.reload();
    await a.p.getByLabel("Battle menu").waitFor();
    await a.click("Social");
    await a.click("Already registered? Sign in");
    await a.login();
    await a.click("Sign in");
    await a.p.getByLabel("Sign out").waitFor();
    await b.click("Share defense with friends");
    await a.search("lynx");
    await a.click("Add friend");
    await a.p.getByText("Request sent").waitFor();
    assert.equal(await a.p.getByLabel("Battle Pip").count(), 0);
    await b.click("Refresh friends");
    await b.click("Accept");
    await b.p.getByLabel("Remove friend").waitFor();
    await a.click("Refresh friends");
    await a.p.getByLabel("Battle Pip").waitFor();
    await a.p.screenshot({ path: "test-results/friends.png" });
    await a.click("Battle Pip");
    await a.click("Basic Attack");
    await a.click("Skip");
    assert.equal(
      await a.p.evaluate(
        () => JSON.parse(localStorage.getItem("flexwars.v1")).battle.mode,
      ),
      "local defense",
    );
    await a.click("Social");
    await a.click("Sign out");
    await a.p.getByLabel("Create account").waitFor();
    await a.p.reload();
    await a.p.getByLabel("Start tutorial").waitFor();
    await a.click("Skip tutorial");
    await a.click("Social");
    await a.click("Already registered? Sign in");
    await a.login();
    await a.click("Sign in");
    await a.click("Remove friend");
    await a.search(b.id);
    await a.p.getByLabel("Add friend").waitFor();
    assert.equal(await a.p.getByLabel("Battle Pip").count(), 0);
    console.log(
      "PASS isolated registration, sign in, username & UID search, accepted friends only, defense duel and removal",
    );
  } finally {
    await browser.close();
    server.close();
    accounts.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
