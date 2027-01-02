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
  const p = await browser.newPage({ viewport: { width: 1280, height: 850 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(15000);
  const field = (k) => p.getByLabel(k, { exact: true }),
    tap = (k) => field(k).click();
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("flexwars.v1")));
  const shot = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.screenshot({ path: "test-results/study-" + name + ".png" });
  };
  try {
    await p.goto("http://127.0.0.1:" + server.address().port + "/");
    await tap("Skip tutorial");
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    await p.context().setOffline(true);
    await p.reload();
    await tap("Train");
    await field("Quick").waitFor();
    await shot("desktop");
    for (const mode of ["Quick", "Chill", "Memory"]) {
      await tap(mode);
      for (let i = 0; i < 3; i++) {
        if (mode === "Memory") await tap("Hide code");
        const q = (await state()).train.items[i];
        await tap(
          mode === "Chill" ? "Tile " + (q.answer + 1) : q.options[q.answer],
        );
        await tap(i === 2 ? "Finish set" : "Next task");
      }
    }
    assert.equal((await state()).points, 90);
    await tap("Study decks");
    await tap("New deck");
    const notes = "Paste notes or SD1 code";
    await field("Deck name").fill("Planet facts");
    await field(notes).fill(
      "Red planet: Mars\n- Largest planet: Jupiter\nQ: Our home planet\nA: Earth\nClosest to the Sun: Mercury",
    );
    await tap("Preview notes");
    await field("Answer 4").waitFor();
    await tap("Save deck");
    await tap("Edit deck");
    await field("Deck name").fill("Our solar system");
    await tap("Save deck");
    await tap("Flip cards");
    await tap("Flip card");
    await p.getByText("Mars", { exact: true }).waitFor();
    await tap("Next card");
    await tap("Close study view");
    await tap("Share code");
    const code = await field("Deck code").inputValue();
    assert(code.startsWith("SD1-"));
    await tap("Close study view");
    await tap("Start quiz");
    const facts = JSON.parse(code.slice(4)).cards;
    for (let i = 0; i < 3; i++) {
      if (i === 0) await shot("quiz");
      const text = await p.locator("body").innerText();
      const card = facts.find((c) => text.includes(c.front));
      assert(card, "Expected a question from this deck");
      await tap(card.back);
      if (i !== 2) await tap("Next question");
    }
    await p.getByText(/3\/3 correct · \+30 Points/).waitFor();
    assert.equal((await state()).points, 120);
    await p.reload();
    await tap("Train");
    await tap("Study decks");
    await tap("Open Our solar system");
    assert.equal((await state()).points, 120);
    await tap("Delete deck");
    await tap("Confirm deletion");
    await tap("New deck");
    await field(notes).fill("SD1-invalid");
    await tap("Preview notes");
    await p.getByText(/Incomplete deck/).waitFor();
    await field(notes).fill(code);
    await tap("Preview notes");
    await tap("Save deck");
    await tap("Close study view");
    await p.setViewportSize({ width: 375, height: 812 });
    await tap("Settings");
    await tap("Dark mode");
    await tap("Train");
    await shot("phone-dark");
    await tap("Study decks");
    await field("Open Our solar system").waitFor();
    await shot("decks");
    await tap("Open Our solar system");
    await tap("Flip cards");
    await shot("flip");
    assert.deepEqual(errors, []);
    console.log(
      "PASS offline Quick, Chill, Memory, deck editing, flashcards, quiz receipt, restart and code sharing",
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
