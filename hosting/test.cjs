// Exercise real SQL in one rolled-back transaction. Never create public test users.
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const pg = require("./postgres.cjs");
const transaction = pg.transaction;
let game;
async function post(body, token, route = "social") {
  const req = {
    headers: {
      host: "game.example.test",
      origin: "https://game.example.test",
      "content-type": "application/json",
      authorization: token ? "Bearer " + token : undefined,
    },
    url: "/api/game?route=" + route,
    method: "POST",
    body,
  };
  const res = {
    setHeader() {},
    writeHead(code) {
      this.statusCode = code;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.data = data;
    },
    end(data) {
      this.data = data && JSON.parse(data);
    },
  };
  await game(req, res);
  return res;
}

transaction(async (db, client) => {
  const tables = [
    "players",
    "sessions",
    "profiles",
    "links",
    "blocks",
    "invites",
    "cards",
    "duels",
    "saves",
  ];
  // Check effective permissions, including privileges inherited from other roles.
  const { rows } = await client.query(
    `select relname
       from pg_class
      where relnamespace = 'public'::regnamespace and relkind = 'r'
        and relname = any($1::text[]) and relrowsecurity
        and to_regclass(relname) = oid
        and not exists (
          select 1 from unnest(array['anon','authenticated','service_role']) as client(role_name)
          where has_table_privilege(role_name, oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
             or has_any_column_privilege(role_name, oid, 'SELECT,INSERT,UPDATE,REFERENCES')
        )`,
    [tables],
  );
  assert.deepEqual(rows.map((r) => r.relname).sort(), tables.sort());
  console.log(
    "PASS nine public tables, server lookup, RLS and Data API isolation",
  );
  pg.transaction = (fn) => fn(db);
  game = require("../api/game.js");
  const user = () => ({
    name: "qa-" + randomBytes(6).toString("hex"),
    password: randomBytes(12).toString("hex"),
  });
  const first = user(),
    second = user();
  const join = await post({ action: "join", ...first });
  assert.equal(join.statusCode, 200);
  const { token, id } = join.data;
  const b = (await post({ action: "join", ...second })).data;
  assert.equal((await post({ action: "refresh" }, token)).data.id, id);
  const progress = {
    version: 1,
    schema: 2,
    revision: 23,
    settings: {},
    fighter: { name: "Mira" },
    receipts: [],
    matches: [],
    points: 70,
  };
  assert.equal(
    (await post({ action: "save", progress, baseRevision: 0 }, token)).data
      .revision,
    1,
  );
  assert.equal(
    (await post({ action: "save", progress, baseRevision: 0 }, token))
      .statusCode,
    409,
  );
  assert.equal((await post({ action: "refresh" }, b.token)).data.cloud, null);
  assert.equal(
    (await post({ action: "search", query: second.name }, token)).data.found.id,
    b.id,
  );
  await post({ action: "add", target: b.id }, token);
  assert.equal(
    (await post({ action: "accept", target: id }, b.token)).data.people[0]
      .status,
    "friend",
  );
  const fighter = {
    version: 1,
    name: "Mira",
    color: 0,
    body: "pear",
    form: "Pip",
    coat: 1,
    crown: false,
    signature: "Star",
    effect: "Nova",
  };
  const snapshot = {
    rules: "pip.v2",
    build: { level: 1 },
    lifetime: 0,
    card:
      "FW1-" +
      encodeURIComponent(
        JSON.stringify({
          rules: "duel.v1",
          fighter,
          plan: ["skill", "basic", "ultimate"],
        }),
      ),
  };
  const link = await post({ snapshot }, token, "invites");
  assert.equal(link.statusCode, 201);
  const invite = link.data.id;
  const ticket = randomBytes(16).toString("hex");
  const report = await post(
    { ticket, invite, attacker: snapshot, defender: snapshot },
    b.token,
    "invites/report",
  );
  assert.equal(report.statusCode, 200);
  const history = await post({ links: [] }, token, "invites/history");
  assert.equal(history.data.records[0].name, second.name);
  assert.equal(
    (await post({ links: [] }, b.token, "invites/history")).data.records.length,
    0,
  );
  assert.equal((await post({ action: "logout" }, token)).statusCode, 200);
  assert.equal((await post({ action: "refresh" }, token)).statusCode, 401);
  const login = (await post({ action: "login", ...first })).data;
  assert.deepEqual(login.cloud.data, progress);
  assert.equal(login.id, id);
  console.log(
    "PASS Supabase sessions, cloud save, stale write protection, isolation, friends, challenges and replay history",
  );
  return { status: 409 }; // transaction helper rolls back these test records
}).catch((e) => {
  console.error(
    e.code || e.name,
    e.stack?.split("\n").find((l) => l.includes("test.cjs")),
  );
  process.exitCode = 1;
});
