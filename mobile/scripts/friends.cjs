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
        await field("Password").fill("aaaaaaaa");
      };
      await p.goto(url);
      await click("Skip tutorial");
      await click("Social");
      await click("Sign in or register");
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

    assert.ok(
      await a.p.evaluate(() => localStorage.getItem("flexwars.session.v1")),
    );
    await a.p.reload();
    await a.p.getByLabel("Profile · Sora", { exact: true }).waitFor();
    await a.click("Profile · Sora");
    await a.p.getByLabel("Sign out").waitFor();

    await a.click("My Pip");
    await a.p.getByLabel("Fighter name").fill("Boba");
    await a.click("Profile · Sora");
    await a.p.getByText("Progress saved to your account").waitFor();
    const device = await browser.newPage({
      serviceWorkers: "block",
      viewport: { width: 1200, height: 800 },
    });
    await device.goto(url);
    const field = (k) => device.getByLabel(k, { exact: true });
    await field("Skip tutorial").click();
    await field("Sign in/register").click();
    await field("Already registered? Sign in").click();
    await field("Username").fill("Sora");
    await field("Password").fill("aaaaaaaa");
    await field("Sign in").click();
    await field("Profile · Sora").waitFor();
    await field("My Pip").click();
    assert.equal(await field("Fighter name").inputValue(), "Boba");
    await device.close();
    await a.click("My Pip");
    await a.p.getByLabel("Fighter name").fill("Pip");
    await a.click("Profile · Sora");
    await a.p.getByText("Progress saved to your account").waitFor();
    await a.click("Sign out");
    await a.p.getByLabel("Sign in/register", { exact: true }).waitFor();
    assert.equal(
      await a.p.evaluate(() => localStorage.getItem("flexwars.session.v1")),
      null,
    );
    await a.p.reload();
    await a.p.getByLabel("Sign in/register", { exact: true }).waitFor();

    await a.p.evaluate(() =>
      localStorage.setItem("flexwars.session.v1", "invalid-expired-token"),
    );
    const rejected = a.p.waitForResponse(
      (r) => r.url().endsWith("/social") && r.status() === 401,
    );
    await a.p.reload();
    await rejected;
    await a.p.waitForFunction(
      () => localStorage.getItem("flexwars.session.v1") === null,
    );
    await a.p.getByLabel("Sign in/register", { exact: true }).waitFor();

    await a.click("Social");
    await a.click("Sign in or register");
    await a.click("Already registered? Sign in");
    await a.login();
    await a.click("Sign in");
    await a.p.getByLabel("Sign out").waitFor();
    await b.click("Share defense with friends");
    await b.p.getByLabel("Enable public challenges").waitFor();
    await a.click("My friends");
    await a.click("Add friend");
    await a.search("lynx");
    await a.click("Send request");
    await a.p.getByText("Request sent").waitFor();
    await a.click("Leaderboard");
    assert.equal(await a.p.getByLabel("View Lynx").count(), 0);
    await b.click("My friends");
    await b.click("Refresh friends");
    await b.click("Accept");
    await b.p.getByLabel("Remove friend").waitFor();
    await a.click("Refresh friends");
    await a.p.getByLabel("View Lynx").waitFor();
    await a.p.screenshot({ path: "test-results/pip-board.png" });
    await a.click("Social");
    await a.p.screenshot({ path: "test-results/pip-friends.png" });
    const c = await user("River");
    await c.click("Leaderboard");
    await c.click("Refresh friends");
    await c.p.getByText(/Start by adding/).waitFor();
    assert.equal(await c.p.getByLabel("View Lynx").count(), 0);
    await c.click("Battle");
    await c.click("Public");
    assert.equal(await c.p.getByLabel("View Lynx").count(), 0);
    await b.click("Account");
    await b.click("Enable public challenges");
    await b.p.getByLabel("Leave public list").waitFor();
    await c.click("Refresh public");
    await c.p.getByLabel("View Lynx").waitFor();
    await c.click("Leaderboard");
    assert.equal(await c.p.getByLabel("View Lynx").count(), 0);
    await a.click("Battle");
    await a.click("Friends");
    await a.click("Battle Pip");
    await a.click("Basic Attack");
    await a.click("Skip");
    assert.equal(
      await a.p.evaluate(
        (id) =>
          JSON.parse(localStorage.getItem("flexwars.v1." + id)).battle.mode,
        a.id,
      ),
      "challenge",
    );

    const sent = a.p.waitForResponse((response) =>
      response.url().endsWith("/invites/report"),
    );
    await a.click("Skill");
    await a.click("Skip");
    await a.click("Ultimate");
    await a.click("Skip");
    assert.equal((await sent).status(), 200);
    await a.click("Log");
    await a.click("Attack Log");
    await a.p.getByLabel("Replay attack against Pip").waitFor();
    await b.click("Log");
    await b.p.getByLabel("Replay defense against Pip").waitFor();
    await b.p.getByText("Sora · Pip").waitFor();
    await b.p.getByText("NEW DEFENSE", { exact: true }).waitFor();
    await b.p.getByLabel("1 unread defense").waitFor();
    const points = async () =>
      b.p.evaluate(
        (id) => JSON.parse(localStorage.getItem("flexwars.v1." + id)).points,
        b.id,
      );
    const before = await points();
    for (const width of [390, 1280]) {
      await b.p.setViewportSize({ width, height: 844 });
      for (const theme of ["Dark mode", "Light mode"]) {
        await b.click("Settings");
        await b.click(theme);
        await b.click("Log");
        await b.p.getByText("NEW DEFENSE", { exact: true }).waitFor();
        await b.p.screenshot({
          path:
            "test-results/defense-" +
            width +
            "-" +
            theme.split(" ")[0] +
            ".png",
        });
      }
    }
    await b.click("Replay defense against Pip");
    await b.click("Skip");
    await b.click("Close replay");
    await b.p.getByText("Sora · Pip").waitFor();
    assert.equal(await points(), before);
    await b.p.reload();
    await b.p.getByLabel("Profile · Lynx").waitFor();
    await b.click("Log");
    await b.p.getByText("Sora · Pip").waitFor();
    assert.equal(await b.p.getByText("NEW DEFENSE").count(), 0);
    await a.p.getByText("Lynx · Pip").waitFor();
    await c.click("Log");
    await c.p.getByText("No defenses yet").waitFor();
    assert.equal(await c.p.getByLabel("Replay defense against Pip").count(), 0);
    await a.click("Social");
    await a.click("Remove friend");
    await a.p.getByLabel("Remove friend").waitFor({ state: "detached" });
    await a.click("Add friend");
    await a.search(b.id);
    await a.click("Send request");
    await a.p.getByText("Request sent").waitFor();
    await a.click("Block");
    await a.p.getByText("Request sent").waitFor({ state: "detached" });
    await a.search(b.id);
    await a.p.getByText(/Player not found/).waitFor();
    await a.click("Battle");
    await a.click("Public");
    assert.equal(await a.p.getByLabel("View Lynx").count(), 0);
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
