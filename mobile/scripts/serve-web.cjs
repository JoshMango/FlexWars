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
function createServer(accounts, file) {
  const invites = require("./invitations.cjs").invitations(file);
  if (!fs.existsSync(path.join(dir, "sw.js")))
    throw Error("Run npm run build:web first.");
  function inventory() {
    return new Map(
      fs
        .readdirSync(dir, { recursive: true })
        .filter((f) => types[path.extname(f)])
        .map((f) => ["/" + f.split(path.sep).join("/"), path.join(dir, f)]),
    );
  }
  let files = inventory();
  const server = http.createServer((req, res) => {
    if (accounts && req.url === "/social") return accounts.handle(req, res);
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
      if (name.startsWith("/c/")) files = inventory();
      return invites.handle(
        req,
        res,
        name,
        () => fs.readFileSync(path.join(dir, "index.html"), "utf8"),
        accounts?.identity(req),
        accounts?.blocked,
        accounts?.visibleDefense,
        accounts?.displayName,
      );
    }
    // Rebuilds replace Metro's hashed filenames even while this server is open.
    if (["/", "/play.html", "/index.html", "/sw.js"].includes(name))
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
  });
  server.once("close", invites.close);
  return server;
}
if (require.main === module) {
  const lan = process.argv.includes("--lan");
  const port = Number(process.env.PORT || (lan ? 4188 : 4187));
  let accounts;
  if (!lan) {
    const folder = path.resolve(__dirname, "../../.cache");
    fs.mkdirSync(folder, { recursive: true });
    accounts = require("./social.cjs").directory(
      path.join(folder, "friends.sqlite"),
    );
  }
  const store = path.resolve(__dirname, "../../.cache");
  fs.mkdirSync(store, { recursive: true });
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
module.exports = { createServer };
