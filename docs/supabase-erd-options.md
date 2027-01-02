# FlexWars — Supabase Migration ERD Options & Historical Battle Replay Architecture

**Author:** `bern` · **Related Linear Issues:** `FLE-16` (Supabase Migration), `FLE-21` (Historical Battle Replay System), `FLE-5` (Unread Defense Notifications)

> [!NOTE]
> **For Mango (`JoshMango`):** Please review the three Supabase (PostgreSQL + Auth + Storage + RLS) ERD options below and comment which option (**Option A**, **Option B**, or **Option C**) you prefer — plus whether bot/exhibition replays should sync to Supabase or stay local-only — before we write SQL migrations or provision Supabase.

---

## 1. Current State (What We Are Migrating From)

Today FlexWars splits persistence across **three local stores**:

| Current Store | Tables / Keys | Pain Points to Solve in Supabase |
|---|---|---|
| `mobile/scripts/social.cjs` (SQLite) | `players`, `profiles`, `blocks`, `links`, `sessions` | Loopback-only (`127.0.0.1:4187`), custom `scrypt` password hashing, single-machine DB |
| `mobile/scripts/invitations.cjs` (SQLite) | `invites`, `cards` (`BLOB`), `duels` | PNG preview cards stored as SQLite `BLOB`s; only web `challenge` duels are logged on the server |
| Client KV (`expo-sqlite/kv-store` / `localStorage`) | `flexwars.v1` (`Save` JSON), `flexwars.session.v1` | `s.matches` capped at **50** locally (older bot/exhibition matches dropped); no cross-device sync; no verified leaderboards |

### Why Deterministic Battle Replays Fit FlexWars Perfectly
`mobile/src/game/duel.ts` is **100% deterministic**: given `rules_version`, two frozen fighter snapshots (cosmetics + build level/perk/skills), and the 3-turn move pair `[["skill","basic"], ...]`, the client replays the full 3D battle identically via `rebuild()` / `resolve()`.
- **Storage cost:** ~0.6–1.5 KB JSON per battle instead of MBs of video.
- **Historical safety (`AGENTS.md` Rule #11):** Freezing both fighter snapshots + `rules_version` (`duel.v1`, future `pip.v3`, `trivia_clash.v1`) guarantees old replays still render retired outfits/forms and produce identical outcomes even after balance patches.
- **Zero-reward invariant (`AGENTS.md` Rule #5):** Replays are read-only projections; watching a replay never mutates Points, streaks, wins, or crowns.

---

## 2. Option A — Lean Mirror + Replay Archive (Fastest Migration)

**Best for:** Getting off SQLite onto Supabase in **1 sprint** with minimal changes to `mobile/src/data/profile.ts`.

- Replaces `players.salt/secret` + `sessions` with **Supabase Auth** (`auth.users`).
- Moves `cards.image BLOB` into **Supabase Storage** (`invite-cards` bucket, referenced by `card_storage_path`).
- Keeps offline game progression as a synced `save_json` blob (`player_saves`) while promoting **every battle** (bot, practice, challenge, local defense, future Trivia Clash) into an append-only `battle_replays` table.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 account"
    PROFILES ||--o| PLAYER_SAVES : "syncs Save JSON"
    PROFILES ||--o{ FRIENDSHIPS : "participant"
    PROFILES ||--o{ BLOCKS : "blocks"
    PROFILES ||--o{ CHALLENGE_INVITES : "creates"
    PROFILES ||--o{ BATTLE_REPLAYS : "attacker or defender"
    CHALLENGE_INVITES ||--o{ BATTLE_REPLAYS : "originates"

    AUTH_USERS {
        uuid id PK
        text email
        timestamptz created_at
    }

    PROFILES {
        uuid id PK,FK
        text uid UK
        text username UK
        jsonb active_defense
        boolean listed
        int lifetime_points
        timestamptz updated_at
    }

    PLAYER_SAVES {
        uuid user_id PK,FK
        int schema_version
        int revision
        jsonb save_json
        timestamptz updated_at
    }

    FRIENDSHIPS {
        uuid user_a PK,FK
        uuid user_b PK,FK
        uuid sender_id FK
        boolean accepted
        timestamptz created_at
    }

    BLOCKS {
        uuid owner_id PK,FK
        uuid target_id PK,FK
        timestamptz created_at
    }

    CHALLENGE_INVITES {
        uuid id PK
        uuid owner_id FK
        text guest_secret_hash
        jsonb snapshot_json
        text card_storage_path
        timestamptz expires_at
        boolean revoked
        timestamptz created_at
    }

    BATTLE_REPLAYS {
        uuid id PK
        text ticket UK
        text mode
        text rules_version
        uuid invite_id FK
        uuid attacker_id FK
        uuid defender_id FK
        jsonb attacker_snapshot
        jsonb defender_snapshot
        jsonb move_log
        text outcome
        boolean defender_read
        timestamptz played_at
    }
```

| Pros | Cons / Risks |
|---|---|
| Smallest code diff — `profile.ts` and offline guest play barely change | Weak anti-cheat: client owns `save_json`, so Points/unlocks are self-reported |
| Immediate cross-device sync + unlimited battle replay archive | Hard to query stats across perks/skills/outfits without scanning JSONB |
| Zero SQLite `BLOB` overhead (OG cards live in Supabase Storage CDN) | Conflict resolution on `save_json` is last-write-wins by `revision` |

---

## 3. Option B — Hybrid Normalized Core + Immutable Snapshots (Recommended)

**Best for:** Balancing **fast development** with **verifiable Points/leaderboards**, **deduplicated immutable replays**, **unread defense alerts (`FLE-5`)**, and clean hooks for **Sprints 2–5** (skill upgrades, study decks, live Trivia Clash).

### Key Design Upgrades Over Option A
1. **`defense_snapshots` (Immutable Content-Addressed Builds):** Whenever a player saves/shares a defense or enters a battle, freeze their fighter + build + plan once (`content_hash` deduplicated). Both `challenge_invites` and `battle_replays` reference snapshot IDs — editing your Pip later **never** alters historical replays, and 500 attacks against your shared link store **1** defender snapshot instead of 500 copies.
2. **`training_receipts` (Append-Only Points Ledger):** Every completed training set writes an idempotent receipt (`client_receipt_id UK`), making `lifetime_points`, daily streaks (`FLE-3`), and leaderboards auditable without blocking offline play (synced on reconnect).
3. **`battle_replays` (Universal Historical Replay Table):** Stores every battle mode (`exhibition`, `practice`, `challenge`, `local_defense`, `trivia_clash`) with `rules_version`, frozen snapshots (or inline guest JSONB for anonymous challengers), compact deterministic `actions_json`, precomputed summary (`outcome`, `attacker_hp_end`, `defender_hp_end`, `rounds_played`) for instant list rendering, `is_public` for shareable replay links, and `defender_read_at` for `FLE-5` notifications.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 account"
    PROFILES ||--o{ DEFENSE_SNAPSHOTS : "authors"
    PROFILES ||--o{ CHALLENGE_INVITES : "creates"
    DEFENSE_SNAPSHOTS ||--o{ CHALLENGE_INVITES : "freezes build"
    PROFILES ||--o{ FRIENDSHIPS : "connects"
    PROFILES ||--o{ BLOCKS : "blocks"
    PROFILES ||--o{ TRAINING_RECEIPTS : "earns points"
    PROFILES ||--o{ BATTLE_REPLAYS : "attacker or defender"
    DEFENSE_SNAPSHOTS ||--o{ BATTLE_REPLAYS : "frozen fighter state"
    CHALLENGE_INVITES ||--o{ BATTLE_REPLAYS : "triggered by"
    PROFILES ||--o{ STUDY_DECKS : "publishes (Sprint 3)"

    AUTH_USERS {
        uuid id PK
        text email
        timestamptz created_at
    }

    PROFILES {
        uuid id PK,FK
        text uid UK
        text username UK
        boolean is_public
        int pip_level
        jsonb skill_levels
        jsonb equipped_cosmetics
        jsonb owned_cosmetics
        jsonb owned_perks
        text equipped_perk
        int lifetime_points
        int spendable_points
        int daily_streak
        text last_streak_day
        boolean crown_earned
        uuid active_defense_id FK
        timestamptz updated_at
    }

    DEFENSE_SNAPSHOTS {
        uuid id PK
        uuid owner_id FK
        text rules_version
        text content_hash UK
        jsonb fighter_json
        jsonb build_json
        jsonb plan_json
        timestamptz created_at
    }

    CHALLENGE_INVITES {
        uuid id PK
        uuid owner_id FK
        uuid defense_snapshot_id FK
        text guest_secret_hash
        text card_storage_path
        timestamptz expires_at
        boolean revoked
        timestamptz created_at
    }

    BATTLE_REPLAYS {
        uuid id PK
        text ticket UK
        text mode
        text rules_version
        uuid invite_id FK
        uuid attacker_id FK
        uuid defender_id FK
        uuid attacker_snapshot_id FK
        uuid defender_snapshot_id FK
        jsonb guest_attacker_json
        jsonb actions_json
        jsonb extra_events_json
        text outcome
        int attacker_hp_end
        int defender_hp_end
        int rounds_played
        boolean is_public
        timestamptz defender_read_at
        timestamptz played_at
    }

    TRAINING_RECEIPTS {
        uuid id PK
        uuid user_id FK
        text client_receipt_id UK
        text mode
        int score
        int base_points
        int streak_bonus
        boolean verified
        timestamptz completed_at
    }

    FRIENDSHIPS {
        uuid user_a PK,FK
        uuid user_b PK,FK
        uuid sender_id FK
        boolean accepted
        timestamptz created_at
    }

    BLOCKS {
        uuid owner_id PK,FK
        uuid target_id PK,FK
        timestamptz created_at
    }

    STUDY_DECKS {
        uuid id PK
        uuid owner_id FK
        text title
        text share_code UK
        boolean is_public
        jsonb cards_json
        timestamptz created_at
    }
```

| Pros | Cons / Risks |
|---|---|
| Clean deduplication: 1 `defense_snapshot` serves 1,000+ attacks | Medium migration effort (~2–3x Option A) |
| Fast SQL queries for leaderboards, unread defense badges (`FLE-5`), and filtered battle history | Needs a small client sync adapter bridging offline `Save` <-> Supabase tables |
| `extra_events_json` cleanly supports future `Trivia Clash` (question IDs + answer ms) without altering `duel.v1` | Offline receipts start `verified = false` until server-checked training lands in Sprint 5 |
| Straightforward Postgres Row-Level Security (RLS) per table | — |

---

## 4. Option C — Fully Normalized & Server-Authoritative (Competitive Scale)

**Best for:** Ranked public seasons, strict server-side anti-cheat (every Point mint, spend, and round validated in Postgres RPCs / Edge Functions), and deep per-round gameplay analytics.

- Splits `battle_replays` into `battles` + `battle_rounds` (1 row per round).
- Replaces mutable point counters with a double-entry `point_ledger` and normalizes `player_inventory`, `pip_skill_levels`, `study_decks`, and `study_cards`.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 account"
    PROFILES ||--o{ PIP_SKILL_LEVELS : "upgrades"
    PROFILES ||--o{ PLAYER_INVENTORY : "owns cosmetics and perks"
    PROFILES ||--o{ POINT_LEDGER : "double-entry points"
    PROFILES ||--o{ DEFENSE_SNAPSHOTS : "freezes"
    DEFENSE_SNAPSHOTS ||--o{ CHALLENGE_INVITES : "shares"
    PROFILES ||--o{ FRIENDSHIPS : "friends"
    PROFILES ||--o{ BLOCKS : "blocks"
    PROFILES ||--o{ BATTLES : "plays"
    CHALLENGE_INVITES ||--o{ BATTLES : "originates"
    DEFENSE_SNAPSHOTS ||--o{ BATTLES : "participant snapshots"
    BATTLES ||--|{ BATTLE_ROUNDS : "1 to N rounds"
    PROFILES ||--o{ STUDY_DECKS : "authors"
    STUDY_DECKS ||--|{ STUDY_CARDS : "contains"

    AUTH_USERS {
        uuid id PK
        text email
    }

    PROFILES {
        uuid id PK,FK
        text uid UK
        text username UK
        int pip_level
        boolean is_public
        boolean crown_earned
        timestamptz created_at
    }

    PIP_SKILL_LEVELS {
        uuid user_id PK,FK
        text slot PK
        int level
        timestamptz updated_at
    }

    PLAYER_INVENTORY {
        uuid user_id PK,FK
        text item_type PK
        text item_key PK
        boolean equipped
        timestamptz acquired_at
    }

    POINT_LEDGER {
        uuid id PK
        uuid user_id FK
        text idempotency_key UK
        text reason
        int delta_spendable
        int delta_lifetime
        boolean verified
        timestamptz created_at
    }

    DEFENSE_SNAPSHOTS {
        uuid id PK
        uuid owner_id FK
        text rules_version
        text content_hash UK
        jsonb fighter_json
        jsonb build_json
        jsonb plan_json
        timestamptz created_at
    }

    CHALLENGE_INVITES {
        uuid id PK
        uuid owner_id FK
        uuid defense_snapshot_id FK
        text guest_secret_hash
        text card_storage_path
        timestamptz expires_at
        boolean revoked
    }

    BATTLES {
        uuid id PK
        text ticket UK
        text mode
        text rules_version
        uuid invite_id FK
        uuid attacker_id FK
        uuid defender_id FK
        uuid attacker_snapshot_id FK
        uuid defender_snapshot_id FK
        text outcome
        boolean is_public
        timestamptz defender_read_at
        timestamptz played_at
    }

    BATTLE_ROUNDS {
        uuid battle_id PK,FK
        int round_no PK
        text attacker_move
        text defender_move
        int attacker_dmg
        int defender_dmg
        int attacker_hp_after
        int defender_hp_after
        boolean attacker_counter
        boolean defender_counter
        jsonb trivia_event_json
    }

    FRIENDSHIPS {
        uuid user_a PK,FK
        uuid user_b PK,FK
        uuid sender_id FK
        boolean accepted
    }

    BLOCKS {
        uuid owner_id PK,FK
        uuid target_id PK,FK
    }

    STUDY_DECKS {
        uuid id PK
        uuid owner_id FK
        text title
        text share_code UK
        boolean is_public
    }

    STUDY_CARDS {
        uuid id PK
        uuid deck_id FK
        text prompt
        jsonb choices_json
        int answer_index
        text explanation
    }
```

| Pros | Cons / Risks |
|---|---|
| Strictest integrity (double-entry `point_ledger`, server-authoritative economy) | Largest rewrite across `profile.ts`, `challenge.ts`, `Catalog.tsx`, and offline storage |
| Native SQL analytics on every move, counter, perk, and study card | Complex offline-first queue + conflict reconciliation for Expo mobile airplane mode |
| Zero JSONB bloat on battle logs or study decks | Overkill until FlexWars has public competitive seasons |

---

## 5. Side-by-Side Comparison

| Dimension | Option A (Lean Mirror) | Option B (Hybrid Core — Recommended) | Option C (Fully Normalized) |
|---|---|---|---|
| **Migration effort** | Low (1 sprint) | Medium (1.5–2 sprints) | High (3+ sprints) |
| **Offline-first fit (Expo + PWA)** | Excellent | Strong | Hard (needs multi-table sync queue) |
| **Historical battle replay quality** | Full 3D deterministic (duplicated snapshots) | Full 3D deterministic + deduplicated snapshots + unread alerts | Full 3D deterministic + per-round SQL analytics |
| **Anti-cheat / verified leaderboards** | Low | Medium -> High (receipt ledger) | High (double-entry ledger + RPCs) |
| **Supabase Auth + Storage + RLS** | Yes | Yes | Yes |
| **Room for Sprints 2–5** | Basic | Clean (built-in hooks) | Native |

---

## 6. Key Supabase Platform Notes (Applies to All Options)

1. **Auth (`FLE-20` & `FLE-18`):** Replace `social.cjs` scrypt passwords + `sessions` table with **Supabase Auth** (Email/Username + Anonymous sign-in for seamless guest-to-account upgrade + Facebook OAuth in Sprint 5). Session persistence across refresh/restart is handled natively via `@supabase/supabase-js` with `expo-sqlite/kv-store` (native) / `localStorage` (web).
2. **Row-Level Security (RLS) Rules:**
   - `profiles`: readable if `id = auth.uid()`, `is_public = true`, or accepted friend (and NOT in `blocks`).
   - `battle_replays`: readable if `attacker_id = auth.uid()`, `defender_id = auth.uid()`, `is_public = true`, or guest holds valid `invite_id` + `guest_secret_hash` (via Edge Function). Never expose blocked actors.
   - `challenge_invites`: public `GET` only when `revoked = false AND expires_at > now()`, excluding `guest_secret_hash`.
3. **Storage:** Store generated OG PNG challenge cards (`cards` table today) in a public Supabase Storage bucket `invite-cards/{invite_id}.png` with automatic cleanup when invites expire/revoke.
4. **Replay System UX Scope (`FLE-21`):**
   - Lift the 50-match local cap by archiving deterministic replay packets locally + syncing to `battle_replays`.
   - Unified **Battle History** view with mode filters (`All`, `Attacks`, `Defenses`, `Bot`, `Trivia Clash`), win/loss badges, timestamps, and unread indicators.
   - **3D Replay Player Controls:** Play/Pause, round scrubber (`Round 1 / 2 / 3`), speed (`1x / 2x`), camera orbit/side toggle, reduced-motion / lite-graphics respect, and copyable shareable replay link (when `is_public = true`).
   - Always enforces `AGENTS.md` Rule #5: **0 Points / 0 wins / 0 crowns** from watching or sharing any replay.
