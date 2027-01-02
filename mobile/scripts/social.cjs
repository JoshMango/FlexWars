const {
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
} = require("node:crypto");
const { promisify } = require("node:util");
const derive = promisify(scrypt);
const key = () => randomBytes(32).toString("hex");
const sessionTtl = 7 * 24 * 3600000;
const attemptsByClient = new Map();
const digest = (token) => createHash("sha256").update(token).digest("hex");
let deriving = 0;
function directory(file) {
  const local = typeof file === "string";
  const db = local ? new (require("node:sqlite").DatabaseSync)(file) : file;
  if (local)
    db.exec(`
 CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,name TEXT COLLATE NOCASE UNIQUE NOT NULL,salt TEXT,secret BLOB,card TEXT);
 CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,data TEXT,listed INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS blocks(owner TEXT,target TEXT,PRIMARY KEY(owner,target));
 CREATE TABLE IF NOT EXISTS links(a TEXT,b TEXT,sender TEXT,accepted INTEGER,PRIMARY KEY(a,b));
 CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY,revision INTEGER NOT NULL,data TEXT NOT NULL,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,id TEXT NOT NULL,until INTEGER NOT NULL);
 `);
  const recent = attemptsByClient;
  const pruneSessions = db.prepare("DELETE FROM sessions WHERE until<=?");
  const getSession = db.prepare(
    "SELECT id FROM sessions WHERE token=? AND until>?",
  );
  const putSession = db.prepare(
    "INSERT INTO sessions(token,id,until) VALUES(?,?,?)",
  );
  const delSession = db.prepare("DELETE FROM sessions WHERE token=?");

  const find = db.prepare(
    "SELECT id,name FROM players WHERE id=? OR lower(name)=lower(?)",
  );
  const profile = db.prepare("SELECT id,name FROM players WHERE id=?");

  const denied = db.prepare(
    "SELECT 1 FROM blocks WHERE (owner=? AND target=?) OR (owner=? AND target=?)",
  );
  const blocked = async (a, b) => !!(await denied.get(a, b, b, a));
  const posted = db.prepare("SELECT data,listed FROM profiles WHERE id=?");
  const connections = db.prepare(
    "SELECT p.id,p.name,CASE WHEN accepted=1 THEN 'friend' WHEN sender=? THEN 'sent' ELSE 'incoming' END AS status,CASE WHEN accepted=1 THEN p.card ELSE null END AS card, CASE WHEN accepted=1 THEN v.data END AS snapshot FROM links JOIN players p ON p.id=CASE WHEN a=? THEN b ELSE a END LEFT JOIN profiles v ON p.id=v.id WHERE a=? OR b=?",
  );
  async function handle(req, res, origin, client = "local") {
    const send = (code, data) => {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    };
    const fail = (message, status = 400) => send(status, { message });
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json" ||
      (!origin &&
        !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host)) ||
      (req.headers.origin &&
        req.headers.origin !== (origin || "http://" + req.headers.host))
    )
      return fail("Invalid account request", 403);
    try {
      req.setEncoding("utf8");
      let raw = "";
      for await (const data of req) {
        raw += data;
        if (raw.length > 1300000) return fail("Too long");
      }
      const {
        action,
        name: input,
        progress,
        baseRevision,
        password,
        query = "",
        target,
        snapshot,
        page = 0,
      } = JSON.parse(raw);
      if (action !== "save" && raw.length > 5000) return fail("Too long");
      const now = Date.now();

      let token = req.headers.authorization?.replace(/^Bearer /, "");
      let id = token
        ? (await getSession.get(digest(token), now))?.id
        : undefined;
      if (action === "join" || action === "login") {
        for (const [key, attempts] of recent)
          if (attempts.until <= now) recent.delete(key);
        const attempts = recent.get(client) || { until: now + 60000, count: 0 };
        recent.set(client, attempts);
        if (++attempts.count > 10) return fail("Try again in a minute", 429);
        const name =
          typeof input === "string" ? input.trim().normalize("NFC") : "";
        if (Array.from(name).length < 3 || /\p{Cc}/u.test(name))
          return fail("Use at least 3 characters for your username.");
        if (typeof password !== "string" || Array.from(password).length < 8)
          return fail("Use at least 8 characters for your password.");
        const row = await db
          .prepare("SELECT * FROM players WHERE lower(name)=lower(?)")
          .get(name);
        const salt = row?.salt ?? key();
        if (deriving >= 2) return fail("Please try again in a moment.", 429);
        deriving++;
        const secret = await derive(password, salt, 64, {
          N: 131072,
          r: 8,
          p: 1,
          maxmem: 192 * 1024 * 1024,
        }).finally(() => {
          deriving--;
        });
        if (action === "join") {
          id = randomBytes(6).toString("hex").toUpperCase();
          if (
            !(
              await db
                .prepare(
                  "INSERT INTO players(id,name,salt,secret) VALUES(?,?,?,?) ON CONFLICT DO NOTHING",
                )
                .run(id, name, salt, secret)
            ).changes
          )
            return fail("That name is taken");
        } else {
          if (!row || !timingSafeEqual(row.secret, secret))
            return fail("Check your username and password", 401);
          id = row.id;
        }
        await pruneSessions.run(now);
        token = key();
        await putSession.run(digest(token), id, now + sessionTtl);
      }
      if (!id) return fail("Sign in again", 401);
      if (action === "save") {
        if (
          !Number.isSafeInteger(baseRevision) ||
          baseRevision < 0 ||
          progress?.version !== 1 ||
          progress.schema !== 2 ||
          !Number.isSafeInteger(progress.revision) ||
          !progress.fighter ||
          !progress.settings ||
          !Array.isArray(progress.receipts) ||
          !Array.isArray(progress.matches)
        )
          return fail("Invalid save");
        const payload = JSON.stringify(progress);
        const saved =
          baseRevision === 0
            ? await db
                .prepare(
                  "INSERT INTO saves(id, revision, data) VALUES(?,1,?) ON CONFLICT(id) DO NOTHING",
                )
                .run(id, payload)
            : await db
                .prepare(
                  "UPDATE saves SET data=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND revision=?",
                )
                .run(payload, id, baseRevision);
        if (!saved.changes) return fail("A newer save is available.", 409);
        return send(200, { revision: baseRevision + 1 });
      }
      if (action === "logout") {
        await delSession.run(digest(token));
        return send(200, {});
      }
      if (action === "share") {
        if (!require("./invitations.cjs").decode(snapshot))
          return fail("Invalid defense");
        await db
          .prepare(
            "INSERT INTO profiles(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
          )
          .run(id, JSON.stringify(snapshot));
        await db
          .prepare("UPDATE players SET card=? WHERE id=?")
          .run(snapshot.card, id);
      }
      if (action === "hide" || action === "list")
        await db
          .prepare("UPDATE profiles SET listed=? WHERE id=?")
          .run(Number(action === "list"), id);
      if (action === "withdraw") {
        await db.prepare("DELETE FROM profiles WHERE id=?").run(id);
        await db.prepare("UPDATE players SET card=NULL WHERE id=?").run(id);
      }
      if (["add", "accept", "remove", "block", "unblock"].includes(action)) {
        if (
          target === id ||
          typeof target !== "string" ||
          !(await profile.get(target))
        )
          return fail("Unknown player");
        const [a, b] = [id, target].sort();
        if (action === "block") {
          await db
            .prepare("INSERT INTO blocks VALUES(?,?) ON CONFLICT DO NOTHING")
            .run(id, target);
          await db.prepare("DELETE FROM links WHERE a=? AND b=?").run(a, b);
        } else if (action === "unblock")
          await db
            .prepare("DELETE FROM blocks WHERE owner=? AND target=?")
            .run(id, target);
        else if (await blocked(id, target)) return fail("Player unavailable");
        if (action === "add")
          await db
            .prepare("INSERT INTO links VALUES(?,?,?,0) ON CONFLICT DO NOTHING")
            .run(a, b, id);
        if (action === "accept")
          await db
            .prepare(
              "UPDATE links SET accepted=1 WHERE a=? AND b=? AND sender=?",
            )
            .run(a, b, target);
        if (action === "remove")
          await db.prepare("DELETE FROM links WHERE a=? AND b=?").run(a, b);
      }
      const me = await profile.get(id);
      if (!me) {
        await delSession.run(digest(token));
        return fail("Sign in again", 401);
      }
      const found =
        action === "search" && typeof query === "string"
          ? await find.get(query.toUpperCase(), query.normalize("NFC"))
          : null;
      const offset =
        Number.isSafeInteger(page) && page >= 0 && page < 1000000 ? page : 0;
      const list = await db
        .prepare(
          "SELECT p.id,p.name,v.data FROM players p JOIN profiles v ON v.id=p.id WHERE v.listed=1 AND p.id<>? AND NOT EXISTS(SELECT 1 FROM blocks WHERE (owner=p.id AND target=?) OR (owner=? AND target=p.id)) ORDER BY p.name LIMIT 11 OFFSET ?",
        )
        .all(id, id, id, offset * 10);
      const existing = ["login", "join", "refresh"].includes(action)
        ? await db.prepare("SELECT revision,data FROM saves WHERE id=?").get(id)
        : undefined;
      send(200, {
        cloud: existing
          ? {
              revision: Number(existing.revision),
              data: local ? JSON.parse(existing.data) : existing.data,
            }
          : ["login", "join", "refresh"].includes(action)
            ? null
            : undefined,
        ...me,
        listed: !!(await posted.get(id))?.listed,
        blocked: await db
          .prepare(
            "SELECT p.id,p.name FROM players p JOIN blocks b ON p.id=b.target WHERE b.owner=?",
          )
          .all(id),
        page: offset,
        more: list.length > 10,
        publicList: list.slice(0, 10).map(({ name, id, data }) => ({
          id,
          name,
          snapshot: JSON.parse(data),
        })),
        token,
        shared: !!(
          await db.prepare("SELECT card FROM players WHERE id=?").get(id)
        ).card,
        people: (await connections.all(id, id, id, id)).map((p) => ({
          ...p,
          snapshot:
            p.status === "friend"
              ? JSON.parse(p.snapshot ?? "null")
              : undefined,
        })),
        self: found?.id === id,
        found:
          found && (found.id === id || (await blocked(id, found.id)))
            ? null
            : found,
      });
    } catch (error) {
      if (!local && !(error instanceof SyntaxError)) throw error;
      fail("Unable to process request");
    }
  }
  return {
    handle,
    blocked,
    async displayName(id) {
      return (await profile.get(id))?.name;
    },
    async visibleDefense(viewer, id) {
      if (!viewer || !id || viewer === id || (await blocked(viewer, id)))
        return;
      const row = await posted.get(id);
      if (!row) return;
      if (!row.listed) {
        const [a, b] = [viewer, id].sort();
        if (
          !(await db
            .prepare("SELECT 1 FROM links WHERE a=? AND b=? AND accepted=1")
            .get(a, b))
        )
          return;
      }
      return JSON.parse(row.data);
    },
    async identity(req) {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      if (!token) return undefined;
      const now = Date.now();
      return (await getSession.get(digest(token), now))?.id;
    },
    close: () => db.close(),
  };
}
module.exports = { directory };
