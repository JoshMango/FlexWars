// Simulate the HTTPS proxy against isolated SQLite files. No public accounts.
const { once } = require("node:events");
const { request } = require("node:http");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { createServer } = require("./serve-web.cjs");
const { directory } = require("./social.cjs");
const host = "game.example.test",
  origin = "https://" + host;
async function test() {
  const store = mkdtempSync(join(tmpdir(), "flexwars-web-"));
  const launch = async (fn) => {
    const accounts = directory(join(store, "friends.sqlite"));
    const server = createServer(
      accounts,
      join(store, "invites.sqlite"),
      host,
    ).listen(0, "127.0.0.1");
    await once(server, "listening");
    const call = (path, body, headers = {}) =>
      new Promise((resolve, reject) => {
        const req = request(
          {
            hostname: "127.0.0.1",
            port: server.address().port,
            method: body ? "POST" : "GET",
            path,
            headers: {
              Host: host,
              Origin: origin,
              "Content-Type": "application/json",
              ...headers,
            },
          },
          async (res) => {
            let text = "";
            for await (const data of res) text += data;
            resolve({ status: res.statusCode, text });
          },
        );
        req.on("error", reject);
        req.end(body && JSON.stringify(body));
      });
    try {
      await fn(call);
    } finally {
      await new Promise((done) => server.close(done));
      accounts.close();
    }
  };
  const credentials = { name: "Zoë", password: "abc def!" };
  try {
    await launch(async (call) => {
      assert.equal((await call("/healthz")).status, 200);
      assert.equal(
        (await call("/social", {}, { Origin: "https://other.example.test" }))
          .status,
        403,
      );
      assert.equal(
        (await call("/social", {}, { Host: "other.example.test" })).status,
        421,
      );
      assert.equal(
        (await call("/invites", {}, { Origin: "http://" + host })).status,
        403,
      );
      assert.equal(
        (await call("/social", { action: "join", ...credentials })).status,
        200,
      );
      const page = await call("/c/unavailable");
      assert.ok(page.text.includes('content="' + origin + '/pip-512.png"'));
    });
    await launch(async (call) => {
      assert.equal(
        (await call("/social", { action: "login", ...credentials })).status,
        200,
      );
      assert.equal(
        (
          await call("/social", {
            action: "login",
            ...credentials,
            password: "abc def?",
          })
        ).status,
        401,
      );
    });
    console.log(
      "PASS HTTPS origin, username and password limits, preview URLs and SQLite account persistence across restart",
    );
  } finally {
    rmSync(store, { recursive: true, force: true });
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
