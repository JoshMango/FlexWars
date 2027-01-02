const { Pool } = require("pg");
const fs = require("node:fs");
const path = require("node:path");
let pool;
function database() {
  if (!pool) {
    if (!process.env.FLEXWARS_DATABASE_URL)
      throw Error("Missing server configuration");
    const url = new URL(process.env.FLEXWARS_DATABASE_URL);
    if (!url.hostname.endsWith(".pooler.supabase.com") || url.search)
      throw Error("Expected a Supabase pooler URL without SSL overrides");
    pool = new Pool({
      connectionString: url.toString(),
      ssl: {
        ca: fs.readFileSync(path.join(__dirname, "prod-ca-2021.crt"), "utf8"),
        rejectUnauthorized: true,
      },
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
      allowExitOnIdle: true,
    });
    pool.on("error", (e) => console.error("Postgres pool error", e.code));
  }
  return pool;
}

// Keep SQL and parameters separate. The web and offline servers use the same queries.
function statements(client) {
  return {
    prepare(sql) {
      let i = 0;
      const text = sql.replace(/\?/g, () => "$" + ++i);
      const query = (values) => client.query(text, values);
      return {
        async run(...values) {
          return { changes: (await query(values)).rowCount };
        },
        async all(...values) {
          return (await query(values)).rows;
        },
        async get(...values) {
          return (await query(values)).rows[0];
        },
      };
    },
    close() {},
  };
}
async function transaction(fn) {
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    // Support both sides of the atomic table move during the Vercel rollout.
    await client.query("SET LOCAL search_path TO pg_catalog,flexwars,public");
    const result = await fn(statements(client), client);
    await client.query(result?.status >= 400 ? "ROLLBACK" : "COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
module.exports = { database, transaction };
