/* global __dirname */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const dir = path.resolve(__dirname, "../dist");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".wav": "audio/wav",
  ".txt": "text/plain",
};
const clients = new Map();
function createHandler(accounts, file, publicHost, html) {
  const origin = publicHost && "https://" + publicHost;

  const invites = require("./invitations.cjs").invitations(file);
  if (!html && !fs.existsSync(path.join(dir, "sw.js")))
    throw Error("Run npm run build:web first.");
  function inventory() {
    return new Map(
      fs
        .readdirSync(dir, { recursive: true })
        .filter((f) => types[path.extname(f)])
        .map((f) => ["/" + f.split(path.sep).join("/"), path.join(dir, f)]),
    );
  }
  let files = html ? new Map() : inventory();
  const handle = async (req, res) => {
    if (req.url === "/healthz") return res.writeHead(200).end("ok");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Frame-Options", "DENY");
    let client;
    if (origin) {
      if (req.headers.host !== publicHost)
        return res.writeHead(421).end("Unknown host");
      if (req.method === "POST") {
        if (req.headers.origin !== origin)
          return res.writeHead(403).end("Invalid origin");
        client =
          req.headers["x-forwarded-for"]?.split(",").at(-1).trim() ||
          req.socket?.remoteAddress ||
          "unknown";
        const now = Date.now();
        for (const [id, meter] of clients)
          if (meter.until <= now) clients.delete(id);
        const meter = clients.get(client) || {
          until: now + 60000,
          count: 0,
          shares: 0,
        };
        clients.set(client, meter);
        if (
          ++meter.count > 120 ||
          (req.url === "/invites" && ++meter.shares > 10)
        )
          return res
            .writeHead(429, { "Content-Type": "application/json" })
            .end(JSON.stringify({ message: "Try again in a minute." }));
      }
    }
    if (accounts && req.url === "/social")
      return accounts.handle(req, res, origin, client);
    let name;
    try {
      name = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (
      name.startsWith("/c/") ||
      name.startsWith("/cards/") ||
      name === "/invites" ||
      name.startsWith("/invites/")
    ) {
      if (!origin && name.startsWith("/c/")) files = inventory();
      return invites.handle(
        req,
        res,
        name,
        () => html || fs.readFileSync(path.join(dir, "index.html"), "utf8"),
        await accounts?.identity(req),
        accounts?.blocked,
        accounts?.visibleDefense,
        accounts?.displayName,
        origin,
      );
    }
    // Rebuilds replace Metro's hashed filenames even while this server is open.
    if (!origin && ["/", "/play.html", "/index.html", "/sw.js"].includes(name))
      files = inventory();
    const file = files.get(name === "/" ? "/index.html" : name);
    if (!file || !["GET", "HEAD"].includes(req.method)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)],
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    if (req.method === "HEAD") res.end();
    else
      fs.createReadStream(file)
        .on("error", () => res.destroy())
        .pipe(res);
  };
  return { handle, close: invites.close };
}
function createServer(accounts, file, publicHost) {
  const router = createHandler(accounts, file, publicHost);
  const server = http.createServer(router.handle);
  server.once("close", router.close);
  return server;
}
if (require.main === module) {
  const lan = process.argv.includes("--lan");
  const port = Number(process.env.PORT || (lan ? 4188 : 4187));
  const store = path.resolve(__dirname, "../../.cache");
  fs.mkdirSync(store, { recursive: true });
  const accounts = lan
    ? undefined
    : require("./social.cjs").directory(path.join(store, "friends.sqlite"));
  createServer(
    accounts,
    path.join(store, lan ? "lan-invites.sqlite" : "invites.sqlite"),
  ).listen(port, lan ? "0.0.0.0" : "127.0.0.1", () => {
    console.log("FlexWars   http://127.0.0.1:" + port);
    if (lan)
      for (const net of Object.values(os.networkInterfaces()).flat()) {
        if (net?.family === "IPv4" && !net.internal)
          console.log(
            "Phone on the same network   http://" + net.address + ":" + port,
          );
      }
  });
}
module.exports = { createServer, createHandler };
