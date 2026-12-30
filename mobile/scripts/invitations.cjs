// Local, unranked challenges. This server never settles currency or verified wins.
const { DatabaseSync } = require("node:sqlite");
const { randomBytes, createHash } = require("node:crypto");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const idPattern = /^[a-f0-9]{32}$/;
function decode(snapshot) {
  if (
    snapshot?.rules !== "pip.v2" ||
    typeof snapshot.card !== "string" ||
    snapshot.card.length > 1600 ||
    !snapshot.card.startsWith("FW1-")
  )
    return;
  const { build, lifetime } = snapshot;
  if (
    !Number.isSafeInteger(lifetime) ||
    lifetime < 0 ||
    !Number.isInteger(build?.level) ||
    build.level < 1 ||
    build.level > 5 ||
    ![undefined, "heart", "guard", "rescue"].includes(build.perk)
  )
    return;
  const {
    fighter: f,
    plan,
    rules,
  } = JSON.parse(decodeURIComponent(snapshot.card.slice(4)));
  if (
    !Array.isArray(plan) ||
    rules !== "duel.v1" ||
    plan.length !== 3 ||
    !plan.every(
      (m, i) =>
        m === "basic" ||
        (m === "skill" && plan[i - 1] !== "skill") ||
        (m === "ultimate" && i === 2),
    )
  )
    return;
  if (
    f.body !== "pear" ||
    f.form !== "Pip" ||
    typeof f.name !== "string" ||
    !/^[-\p{L}\p{N} .!?']{1,12}$/u.test(f.name) ||
    !Number.isInteger(f.coat) ||
    f.coat < 0 ||
    f.coat > 3
  )
    return;
  if (
    Object.entries(f.outfit ?? {}).some(
      ([k, v]) =>
        !["Head", "Face", "Torso", "Arms", "Legs", "Shoulders"].includes(k) ||
        !Number.isInteger(v) ||
        v < 0 ||
        v > 7,
    )
  )
    return;
  return f;
}
function invitations(file = ":memory:") {
  const db = new DatabaseSync(file);
  db.exec(
    "CREATE TABLE IF NOT EXISTS invites(id TEXT PRIMARY KEY,secret TEXT,recipe TEXT,expires INTEGER,revoked INTEGER DEFAULT 0)",
  );
  const find = db.prepare("SELECT * FROM invites WHERE id=?");
  async function handle(req, res, path, index, account) {
    const reply = (status, body, type = "application/json") => {
      res.writeHead(status, {
        "Content-Type": type,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(type === "application/json" ? JSON.stringify(body) : body);
    };
    const fail = (message, status = 400) => reply(status, { message });
    const host = req.headers.host;
    if (!/^(localhost|127\.0\.0\.1|[0-9.]+)(:\d+)?$/.test(host))
      return fail("Invalid host");
    if (path.startsWith("/c/")) {
      const id = path.slice(3),
        row = idPattern.test(id) && find.get(id);
      const snap =
        row && !row.revoked && row.expires > Date.now()
          ? JSON.parse(row.recipe)
          : null;
      const title = snap
        ? "Can you beat " +
          decode(snap).name +
          "’s Pip? · Level " +
          snap.build.level
        : "FlexWars challenge";
      const meta =
        '<meta property="og:title" content="' +
        title +
        '"><meta property="og:description" content="Face a saved Pip in three turns. Train and try again."><meta property="og:image" content="http://' +
        host +
        '/pip-512.png"><base href="/">';
      return reply(
        200,
        index().replace("</head>", meta + "</head>"),
        "text/html; charset=utf-8",
      );
    }
    if (req.method === "GET") {
      const id = path.slice("/invites/".length);
      if (!idPattern.test(id)) return fail("Invalid challenge link.");
      const row = find.get(id);
      if (!row) return fail("Challenge not found.", 404);
      if (row.revoked) return fail("This challenge was revoked.", 410);
      if (row.expires < Date.now()) return fail("This challenge expired.", 410);
      const snapshot = JSON.parse(row.recipe);
      if (account && snapshot.owner === account)
        return fail("This is your own challenge.", 409);
      return reply(200, { snapshot });
    }
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json" ||
      (req.headers.origin && req.headers.origin !== "http://" + host)
    )
      return fail("Unavailable", 403);
    try {
      let raw = "";
      for await (const data of req) {
        raw += data;
        if (raw.length > 5000) return fail("Too long");
      }
      const { snapshot, id, secret } = JSON.parse(raw);
      if (path === "/invites/revoke") {
        const r = db
          .prepare("UPDATE invites SET revoked=1 WHERE id=? AND secret=?")
          .run(id, hash(secret));
        return r.changes
          ? reply(200, { ok: true })
          : fail("Cannot revoke this challenge.", 403);
      }
      if (path !== "/invites" || !decode(snapshot))
        return fail("Check your fighter and defense.");
      const recipe = JSON.stringify({
        rules: snapshot.rules,
        build: snapshot.build,
        card: snapshot.card,
        lifetime: snapshot.lifetime,
        owner: account,
      });
      const prior = idPattern.test(id) && find.get(id);
      if (
        prior &&
        !prior.revoked &&
        prior.recipe === recipe &&
        prior.secret === hash(secret) &&
        prior.expires > Date.now()
      )
        return reply(200, { id, secret });
      const key = randomBytes(16).toString("hex"),
        keySecret = randomBytes(32).toString("hex");
      db.prepare(
        "INSERT INTO invites(id,secret,recipe,expires) VALUES(?,?,?,?)",
      ).run(key, hash(keySecret), recipe, Date.now() + 30 * 86400000);
      return reply(201, { id: key, secret: keySecret });
    } catch {
      return fail("Invalid challenge.");
    }
  }
  return { handle, close: () => db.close() };
}
module.exports = { invitations, decode };
