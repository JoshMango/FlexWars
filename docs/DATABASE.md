# Browser database operations

The web client uses /social, /invites, /cards and /c on its own origin. Vercel runs api/game.js using the private flexwars schema. The API validates the session and applies per-player checks. The database login only has schema usage and table access, without schema creation or RLS bypass. No client database key is needed. The server uses scrypt for passwords and stores session token digests. Sign-in is username based. Supabase Auth is not involved.

The [design options](supabase-erd-options.md) describe future alternatives. This release preserves existing usernames and game rules. Social and challenge records live in separate tables. Signed-in account snapshots include the recent bot record and player attacks. Guest-only fights remain on the originating device.

## Set up and migrate

1. Apply the SQL in [the migration](../supabase/migrations/20270102132914_flexwars_web.sql) as a database owner. Enable login for flexwars_api with a random password managed outside source control. Use the project's transaction pooler, database postgres and user flexwars_api.PROJECT_REF. Set FLEXWARS_DATABASE_URL privately on Vercel. The pool uses the [Supabase CA](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) in hosting/prod-ca-2021.crt. Never turn off certificate verification.
2. Take consistent backups of the source SQLite databases. Keep a copy outside Git. Check for writes between backup and cutover. Run `node hosting/import.cjs PATH_TO_FRIENDS_SQLITE PATH_TO_INVITES_SQLITE` from the root with the destination URL in the environment. A previous combined hosted SQLite snapshot is also supported. Never mix unrelated environments. Importing fails on any conflicting row. Existing equal records are skipped. The import compares every source field in the same transaction, including image bytes.
3. Run `node hosting/test.cjs` from the root after web export. It holds one transaction and rolls back the test accounts, links, and game data. Run the complete mobile web suite against isolated local databases. Check Supabase advisors, role grants and source counts separately.
4. Keep old storage read-only until the new release is verified. If reverting after new writes, preserve the PostgreSQL changes and reconcile them before changing the serving database. Maintain independent backups of the private schema.

## Limits

Player saves are private, versioned JSON snapshots. The server accepts up to 1.3 million characters per save request. The game still calculates practice rewards locally. Do not treat client-submitted totals as verified competition results. Replay reports are move sequences and fighter recipes. Preview images are stored as bytea in PostgreSQL and count toward database space. Monitor their growth and save size before wider rollout. The guest browser and native app do not send their local data independently.

Offline edits retry when the signed-in browser reconnects. A session must be valid to upload. When the same save has diverged on different devices, the latest server revision wins on reload and the browser preserves a local recovery copy. No automatic merging of divergent purchases or scores is attempted.
