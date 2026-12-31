// Local, unranked challenges. This server never settles currency or verified wins.
const { DatabaseSync } = require("node:sqlite");
const { randomBytes, createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");
// Older FW1 cards can serialize identical fighter fields in a different order.
const contents = (card) => JSON.parse(decodeURIComponent(card.slice(4)));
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
    f.version !== 1 ||
    typeof f.crown !== "boolean" ||
    (f.shades !== undefined && typeof f.shades !== "boolean") ||
    !Number.isInteger(f.color) ||
    f.color < 0 ||
    f.color > 3 ||
    !["Tempest", "Nova"].includes(f.effect) ||
    typeof f.signature !== "string" ||
    !/^[-\p{L}\p{N} .!?']{1,20}$/u.test(f.signature) ||
    !f.signature.trim() ||
    (f.outfit !== undefined &&
      (!f.outfit || typeof f.outfit !== "object" || Array.isArray(f.outfit))) ||
    f.body !== "pear" ||
    f.form !== "Pip" ||
    typeof f.name !== "string" ||
    !f.name.trim() ||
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

  db.exec("CREATE TABLE IF NOT EXISTS cards(id TEXT PRIMARY KEY,image BLOB)");
  const card = db.prepare("SELECT image FROM cards WHERE id=?");
  db.exec(
    "CREATE TABLE IF NOT EXISTS duels(ticket TEXT PRIMARY KEY,invite TEXT,owner TEXT,actor TEXT,played INTEGER,pair TEXT);CREATE INDEX IF NOT EXISTS owner_duels ON duels(owner);CREATE INDEX IF NOT EXISTS invite_duels ON duels(invite)",
  );
  const find = db.prepare("SELECT * FROM invites WHERE id=?");
  async function handle(
    req,
    res,
    path,
    index,
    account,
    blocked,
    visibleDefense,
    displayName,
  ) {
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
    if (path.startsWith("/cards/")) {
      const id = path.slice(7, -4),
        row = idPattern.test(id) && find.get(id);
      const png =
        row && !row.revoked && row.expires > Date.now() && card.get(id);
      if (!png) return fail("Card unavailable", 404);
      return reply(200, png.image, "image/png");
    }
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
        (snap && card.get(id) ? "/cards/" + id + ".png" : "/pip-512.png") +
        '"><base href="/">';
      return reply(
        200,
        index().replace("<head>", "<head>" + meta),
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
      if (account && snapshot.owner && blocked?.(account, snapshot.owner))
        return fail("Challenge unavailable.", 403);
      return reply(200, { snapshot, expires: row.expires });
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
        if (raw.length > 1400000) return fail("Too long");
      }

      const body = JSON.parse(raw);
      if (path === "/invites/report") {
        const { ticket, invite, profile, attacker, defender } = body;
        if (raw.length > 9000 || !idPattern.test(ticket) || !decode(attacker))
          return fail("Invalid replay.");
        let owner, target;
        if (invite) {
          const row = idPattern.test(invite) && find.get(invite);
          if (!row || row.revoked || row.expires <= Date.now())
            return fail("Challenge unavailable.", 410);
          target = JSON.parse(row.recipe);
          owner = target.owner;
        } else if (typeof profile === "string" && account) {
          owner = profile;
          target = visibleDefense?.(account, profile);
        }
        if (
          !target ||
          (account && owner && (account === owner || blocked?.(account, owner)))
        )
          return fail("Defense unavailable.", 403);
        if (
          !isDeepStrictEqual(contents(target.card), contents(defender.card)) ||
          target.build.level !== defender.build.level ||
          target.build.perk !== defender.build.perk
        )
          return fail("Defense changed.", 409);
        // Store only move plans and fighters. Recipients compute their own local replay.
        const clean = (x) => ({
          card: x.card,
          rules: "pip.v2",
          build: { level: x.build.level, perk: x.build.perk },
          lifetime: 0,
        });
        db.prepare("INSERT OR IGNORE INTO duels VALUES(?,?,?,?,?,?)").run(
          ticket,
          invite ?? null,
          owner ?? null,
          account ?? null,
          Date.now(),
          JSON.stringify([clean(target), clean(attacker)]),
        );
        return reply(200, { ok: true });
      }
      if (path === "/invites/history") {
        const { links } = body;
        if (!Array.isArray(links) || links.length > 200)
          return fail("Invalid links.");
        const rows = account
          ? db.prepare("SELECT * FROM duels WHERE owner=?").all(account)
          : [];
        const owned = db.prepare(
          "SELECT * FROM duels WHERE invite=? AND owner IS NULL",
        );
        for (const { id, secret } of links) {
          if (
            idPattern.test(id) &&
            typeof secret === "string" &&
            find.get(id)?.secret === hash(secret)
          )
            rows.push(...owned.all(id));
        }
        return reply(200, {
          records: rows
            .filter((r) => !(account && r.actor && blocked?.(account, r.actor)))
            .map((r) => ({
              key: r.ticket,
              name:
                r.actor && account === r.owner
                  ? displayName?.(r.actor)
                  : undefined,
              time: r.played,
              pair: JSON.parse(r.pair),
            })),
        });
      }
      const { snapshot, id, secret, preview } = body;
      if (path === "/invites/revoke") {
        const r = db
          .prepare("UPDATE invites SET revoked=1 WHERE id=? AND secret=?")
          .run(id, hash(secret));
        if (r.changes) db.prepare("DELETE FROM cards WHERE id=?").run(id);
        return r.changes
          ? reply(200, { ok: true })
          : fail("Cannot revoke this challenge.", 403);
      }
      if (
        path !== "/invites" ||
        JSON.stringify(snapshot ?? {}).length > 5000 ||
        !decode(snapshot)
      )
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
        return reply(200, {
          id,
          secret,
          expires: prior.expires,
          card: !!card.get(id),
        });
      const key = randomBytes(16).toString("hex"),
        keySecret = randomBytes(32).toString("hex");
      db.prepare(
        "INSERT INTO invites(id,secret,recipe,expires) VALUES(?,?,?,?)",
      ).run(key, hash(keySecret), recipe, Date.now() + 30 * 86400000);

      const png = typeof preview === "string" && Buffer.from(preview, "base64");
      if (
        png &&
        png.length > 32 &&
        png.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" &&
        png.readUInt32BE(16) === 720 &&
        png.readUInt32BE(20) === 900
      )
        db.prepare("INSERT INTO cards VALUES(?,?)").run(key, png);
      return reply(201, {
        id: key,
        secret: keySecret,
        card: !!card.get(key),
        expires: find.get(key).expires,
      });
    } catch {
      return fail("Invalid challenge.");
    }
  }
  return { handle, close: () => db.close() };
}
module.exports = { invitations, decode };
