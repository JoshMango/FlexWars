const { DatabaseSync } = require("node:sqlite");
const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");
const derive = promisify(scrypt);
const key = () => randomBytes(32).toString("hex");
const sessionTtl = 7 * 24 * 3600000;
// For the loopback development server. No sharing on the plain HTTP LAN preview.
function directory(file) {
  const db = new DatabaseSync(file);
  db.exec(`
 CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,name TEXT COLLATE NOCASE UNIQUE NOT NULL,salt TEXT,secret BLOB,card TEXT);
 CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,data TEXT,listed INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS blocks(owner TEXT,target TEXT,PRIMARY KEY(owner,target));
 CREATE TABLE IF NOT EXISTS links(a TEXT,b TEXT,sender TEXT,accepted INTEGER,PRIMARY KEY(a,b));
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,id TEXT NOT NULL,until INTEGER NOT NULL);
 `);
  const recent = [];
  const pruneSessions = db.prepare("DELETE FROM sessions WHERE until<=?");
  const getSession = db.prepare(
    "SELECT id FROM sessions WHERE token=? AND until>?",
  );
  const putSession = db.prepare(
    "INSERT OR REPLACE INTO sessions(token,id,until) VALUES(?,?,?)",
  );
  const delSession = db.prepare("DELETE FROM sessions WHERE token=?");
  const find = db.prepare("SELECT id,name FROM players WHERE id=? OR name=?");
  const profile = db.prepare("SELECT id,name FROM players WHERE id=?");

  const denied = db.prepare(
    "SELECT 1 FROM blocks WHERE (owner=? AND target=?) OR (owner=? AND target=?)",
  );
  const blocked = (a, b) => !!denied.get(a, b, b, a);
  const posted = db.prepare("SELECT data,listed FROM profiles WHERE id=?");
  const connections = db.prepare(
    "SELECT p.id,p.name,CASE WHEN accepted THEN 'friend' WHEN sender=? THEN 'sent' ELSE 'incoming' END AS status,CASE WHEN accepted THEN p.card ELSE null END AS card FROM links JOIN players p ON p.id=CASE WHEN a=? THEN b ELSE a END WHERE a=? OR b=?",
  );
  async function handle(req, res) {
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
      !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host) ||
      (req.headers.origin &&
        req.headers.origin !== "http://" + req.headers.host)
    )
      return fail("Local access only", 403);
    try {
      let raw = "";
      for await (const data of req) {
        raw += data;
        if (raw.length > 5000) return fail("Too long");
      }
      const {
        action,
        name,
        password,
        query = "",
        target,
        snapshot,
        page = 0,
      } = JSON.parse(raw);
      const now = Date.now();
      pruneSessions.run(now);
      let token = req.headers.authorization?.replace(/^Bearer /, "");
      let id = token ? getSession.get(token, now)?.id : undefined;
      if (action === "join" || action === "login") {
        while (recent.length && recent[0] < now - 60000) recent.shift();
        if (recent.length >= 10) return fail("Try again in a minute", 429);
        recent.push(now);
        if (
          typeof name !== "string" ||
          !/^[a-zA-Z][a-zA-Z0-9_]{2,19}$/.test(name) ||
          typeof password !== "string" ||
          password.length < 12 ||
          password.length > 128
        )
          return fail(
            "Use 3–20 letters, digits or _ starting with a letter and a 12–128 character password.",
          );
        const row = db.prepare("SELECT * FROM players WHERE name=?").get(name);
        const salt = row?.salt ?? key();
        const secret = await derive(password, salt, 64, {
          N: 131072,
          r: 8,
          p: 1,
          maxmem: 192 * 1024 * 1024,
        });
        if (action === "join") {
          id = randomBytes(6).toString("hex").toUpperCase();
          if (
            !db
              .prepare(
                "INSERT OR IGNORE INTO players(id,name,salt,secret) VALUES(?,?,?,?)",
              )
              .run(id, name, salt, secret).changes
          )
            return fail("That name is taken");
        } else {
          if (!row || !timingSafeEqual(row.secret, secret))
            return fail("Check your username and password", 401);
          id = row.id;
        }
        token = key();
        putSession.run(token, id, now + sessionTtl);
      }
      if (!id) return fail("Sign in again", 401);
      if (action === "logout") {
        delSession.run(token);
        return send(200, {});
      }
      if (action === "share") {
        if (!require("./invitations.cjs").decode(snapshot))
          return fail("Invalid defense");
        db.prepare(
          "INSERT INTO profiles(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
        ).run(id, JSON.stringify(snapshot));
        db.prepare("UPDATE players SET card=? WHERE id=?").run(
          snapshot.card,
          id,
        );
      }
      if (action === "hide" || action === "list")
        db.prepare("UPDATE profiles SET listed=? WHERE id=?").run(
          Number(action === "list"),
          id,
        );
      if (action === "withdraw") {
        db.prepare("DELETE FROM profiles WHERE id=?").run(id);
        db.prepare("UPDATE players SET card=NULL WHERE id=?").run(id);
      }
      if (["add", "accept", "remove", "block", "unblock"].includes(action)) {
        if (target === id || typeof target !== "string" || !profile.get(target))
          return fail("Unknown player");
        const [a, b] = [id, target].sort();
        if (action === "block") {
          db.prepare("INSERT OR IGNORE INTO blocks VALUES(?,?)").run(
            id,
            target,
          );
          db.prepare("DELETE FROM links WHERE a=? AND b=?").run(a, b);
        } else if (action === "unblock")
          db.prepare("DELETE FROM blocks WHERE owner=? AND target=?").run(
            id,
            target,
          );
        else if (blocked(id, target)) return fail("Player unavailable");
        if (action === "add")
          db.prepare("INSERT OR IGNORE INTO links VALUES(?,?,?,0)").run(
            a,
            b,
            id,
          );
        if (action === "accept")
          db.prepare(
            "UPDATE links SET accepted=1 WHERE a=? AND b=? AND sender=?",
          ).run(a, b, target);
        if (action === "remove")
          db.prepare("DELETE FROM links WHERE a=? AND b=?").run(a, b);
      }
      const me = profile.get(id);
      if (!me) {
        delSession.run(token);
        return fail("Sign in again", 401);
      }
      const found =
        action === "search" && typeof query === "string"
          ? find.get(query.toUpperCase(), query)
          : null;
      const offset =
        Number.isSafeInteger(page) && page >= 0 && page < 1000000 ? page : 0;
      const list = db
        .prepare(
          "SELECT p.id,p.name,v.data FROM players p JOIN profiles v ON v.id=p.id WHERE v.listed=1 AND p.id<>? AND NOT EXISTS(SELECT 1 FROM blocks WHERE (owner=p.id AND target=?) OR (owner=? AND target=p.id)) ORDER BY p.name LIMIT 11 OFFSET ?",
        )
        .all(id, id, id, offset * 10);
      send(200, {
        ...me,
        listed: !!posted.get(id)?.listed,
        blocked: db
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
        shared: !!db.prepare("SELECT card FROM players WHERE id=?").get(id)
          .card,
        people: connections.all(id, id, id, id).map((p) => ({
          ...p,
          snapshot:
            p.status === "friend"
              ? JSON.parse(posted.get(p.id)?.data ?? "null")
              : undefined,
        })),
        self: found?.id === id,
        found:
          found && (found.id === id || blocked(id, found.id)) ? null : found,
      });
    } catch {
      fail("Unable to process request");
    }
  }
  return {
    handle,
    blocked,
    displayName(id) {
      return profile.get(id)?.name;
    },
    visibleDefense(viewer, id) {
      if (!viewer || !id || viewer === id || blocked(viewer, id)) return;
      const row = posted.get(id);
      if (!row) return;
      if (!row.listed) {
        const [a, b] = [viewer, id].sort();
        if (
          !db
            .prepare("SELECT 1 FROM links WHERE a=? AND b=? AND accepted=1")
            .get(a, b)
        )
          return;
      }
      return JSON.parse(row.data);
    },
    identity(req) {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      if (!token) return undefined;
      const now = Date.now();
      pruneSessions.run(now);
      return getSession.get(token, now)?.id;
    },
    close: () => db.close(),
  };
}
module.exports = { directory };
