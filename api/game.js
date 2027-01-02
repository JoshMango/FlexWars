const { transaction } = require("../hosting/postgres.cjs");
const fs = require("node:fs");
const { join } = require("node:path");
const { Readable } = require("node:stream");
const { directory } = require("../mobile/scripts/social.cjs");
const { createHandler } = require("../mobile/scripts/serve-web.cjs");

async function run(db, headers, method, path, body, host, html) {
  const accounts = directory(db);
  const router = createHandler(accounts, db, host, html);
  const req = Object.assign(Readable.from([body]), {
    method,
    headers,
    url: path,
  });
  const result = { headers: {}, status: 200 };
  const reply = {
    setHeader(k, v) {
      result.headers[k] = v;
    },
    writeHead(status, values) {
      result.status = status;
      Object.assign(result.headers, values);
      return reply;
    },
    end(data) {
      result.data = data;
    },
  };
  await router.handle(req, reply);
  return result;
}
module.exports = async (req, res) => {
  const host = req.headers.host;
  const url = new URL(req.url, "https://localhost");
  const path =
    url.pathname === "/api/game"
      ? "/" + url.searchParams.get("route")
      : url.pathname;
  res.setHeader("Cache-Control", "private,no-store");
  if (
    !/^\/(social|invites|invites\/[a-z0-9-]+|cards\/[a-f0-9]+\.png|c\/[a-z0-9-]+)$/.test(
      path,
    )
  )
    return res.status(404).end();
  if (
    !host ||
    !/^[a-z0-9.-]+$/.test(host) ||
    (req.method === "POST" && req.headers.origin !== "https://" + host)
  )
    return res.status(403).end();
  if (!["POST", "GET", "HEAD"].includes(req.method))
    return res.status(405).end();
  try {
    let body = "";
    if (req.method === "POST") {
      if (req.headers["content-type"] !== "application/json")
        return res.status(415).end();
      if (req.body !== undefined)
        body =
          typeof req.body === "string" ? req.body : JSON.stringify(req.body);
      else {
        req.setEncoding("utf8");
        for await (const data of req) body += data;
      }
      if (body.length > 1400000) return res.status(413).end();
    }
    const html = fs.readFileSync(
      join(process.cwd(), "mobile/dist/index.html"),
      "utf8",
    );
    const result = await transaction((db) =>
      run(db, req.headers, req.method, path, body, host, html),
    );
    res.writeHead(result.status, result.headers);
    return res.end(result.data);
  } catch (e) {
    console.error("Game storage request failed", e.name, e.code);
    res
      .status(503)
      .json({ message: "Game server unavailable. Please try again." });
  }
};
