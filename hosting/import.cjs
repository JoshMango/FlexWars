// One-off import from trusted web server SQLite backups. Never overwrite a live row.
const { DatabaseSync } = require("node:sqlite");
const { createHash } = require("node:crypto");
const { resolve } = require("node:path");
const { transaction } = require("./postgres.cjs");
const tables = {
  players: ["id", "name", "salt", "secret", "card"],
  sessions: ["token", "id", "until"],
  profiles: ["id", "data", "listed"],
  links: ["a", "b", "sender", "accepted"],
  blocks: ["owner", "target"],
  invites: ["id", "secret", "recipe", "expires", "revoked"],
  cards: ["id", "image"],
  duels: ["ticket", "invite", "owner", "actor", "played", "pair"],
};
const digest = (x) => createHash("sha256").update(x).digest("hex");
function equal(a, b) {
  if (a == null || b == null) return a === b;
  return a instanceof Uint8Array
    ? Buffer.from(a).equals(b)
    : String(a) === String(b);
}
async function migrate(files) {
  if (!files.length) throw Error("Supply one or more SQLite snapshot paths");
  await transaction(async (db, client) => {
    for (const file of files) {
      const source = new DatabaseSync(resolve(file), { readOnly: true });
      try {
        if (
          source.prepare("PRAGMA integrity_check").get().integrity_check !==
          "ok"
        )
          throw Error("Damaged SQLite source");
        const names = new Set(
          source
            .prepare("SELECT name FROM sqlite_master WHERE type='table'")
            .all()
            .map((r) => r.name),
        );
        const legacy = names.has("web_sessions") && !names.has("sessions");
        for (const [table, fields] of Object.entries(tables)) {
          if (!names.has(table) && !(legacy && table === "sessions")) continue;
          const keys = table === "links" || table === "blocks" ? 2 : 1;
          const query =
            table === "sessions" && legacy
              ? "SELECT digest AS token,id,until FROM web_sessions"
              : "SELECT " + fields.join(",") + " FROM " + table;
          const rows = source.prepare(query).all();
          let inserted = 0;
          for (const row of rows) {
            if (table === "sessions" && !legacy) row.token = digest(row.token);
            const values = fields.map((k) =>
              row[k] instanceof Uint8Array ? Buffer.from(row[k]) : row[k],
            );
            const sql =
              "INSERT INTO " +
              table +
              " (" +
              fields.join(",") +
              ") VALUES (" +
              fields.map((_, i) => "$" + (i + 1)).join(",") +
              ") ON CONFLICT DO NOTHING";
            inserted += (await client.query(sql, values)).rowCount;
            const read =
              "SELECT * FROM " +
              table +
              " WHERE " +
              fields
                .slice(0, keys)
                .map((k, i) => k + "=$" + (i + 1))
                .join(" AND ");
            const saved = (await client.query(read, values.slice(0, keys)))
              .rows[0];
            if (!saved || fields.some((k) => !equal(row[k], saved[k])))
              throw Error("Conflicting " + table + " row, rolling back");
          }
          console.log(table, { verified: rows.length, inserted });
        }
      } finally {
        source.close();
      }
    }
  });
  console.log("Import committed");
}
migrate(process.argv.slice(2)).catch((e) => {
  console.error("Import failed", e.code || e.message);
  process.exitCode = 1;
});
