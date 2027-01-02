# FlexWars Shared Handoff Board

Single shared coordination board for all agents and contributors working on **`JoshMango/FlexWars`**.

- **Canonical location:** `handoff.md` (repo root, published on `main` and synced to feature branches)
- **Last updated:** `2027-01-02 20:28 +08:00` (`bern`)

---

## 1. Contributors & Mandatory Author Labels

Every task, defect, milestone note, or status update in this file **must** label who authored it:

| Author Label | Who | Default Branch | Notes |
|---|---|---|---|
| `mango` | Repo owner (`JoshMango`) & Mango's agents | `main` (or owner feature branches) | Owns repository architecture, root `README.md`, `AGENTS.md`, `SKILLS.md`, and merges into `main`. |
| `bern` | Contributor (`Jbpm3` / Josh Bernard Magsipoc) & Bern's agents | `bern` | Runs a 3-chat workflow (**Main / Orchestrator**, **Implementation Manager**, **QA & Critic**). Keeps personal previews, guides, and screenshots in locally excluded `BERN/` (never committed). |

---

## 2. Shared Project Context (Read First)

- **Architecture & Rules:** Root `AGENTS.md`, `SKILLS.md`, and `README.md` are the source of truth for engineering invariants:
  - Single shared Expo SDK 56 / React 19 / React Native 0.85 / strict TypeScript / Three.js (`0.175.0`) + `@react-three/fiber` implementation in `mobile/` for Android, iOS, and Web/PWA (`*.web.ts(x)` for web adapters only).
  - Deterministic, simultaneous 3-round `duel.v1` combat (no trivia, deadlines, or renderer state inside `duel.ts`; preserve worked fixtures and freeze `pip.v2` challenge builds at kickoff).
  - **Points** are minted **only** by settled offline training sets (atomic write before playback; previews/replays/imported codes grant `0`). Existing Day-1 tests (`profile.test.ts` = `30` pts, `scripts/pip.cjs` = `270` pts) must stay intact.
  - **Single Pip mascot body** with stable cosmetic collection IDs (`0–7` in `mobile/src/characters/closet.ts` — append only).
  - Local Social/Invite server (`scripts/invitations.cjs`, `scripts/social.cjs`) is **loopback-only** (`127.0.0.1:4187`); no hosted backend, OAuth, or paid services are provisioned yet.
- **Verification commands (from `mobile/`):**
  - `npm run typecheck` · `npm run lint` · `npm test` · `npm run build:web` · `npm run test:web`
  - On Windows PowerShell 5.1, use `npm.cmd`, `;` instead of `&&`, and check `$LASTEXITCODE`.
- **Linear Roadmap (`bern`, Team `FlexWars` / `FLE`, Project `FlexWars — Vision Roadmap` / `P-FLE-1`):**
  - **Sprint 1 (`Todo` / `In Progress`):** `FLE-2` (3 web demo bugs: SVG `scale(Infinity)`, missing secondary 3D Pip previews, Catalog row-3 grid gap), `FLE-3` (Daily & Session Training Streaks — **`DONE` on branch `bern`**), `FLE-4` (Expand offline trivia/math/puzzle packs & align IQ Points copy), `FLE-5` (Unread defense log notifications & native log parity), `FLE-20` (Persist login sessions across page refresh & app restart — **active on `bern`**).
  - **Sprint 2 (`Backlog`):** `FLE-6` & `FLE-7` (Genshin-style General Level + 3 individual skill tracks `pip.v3` + `Level Up` UI), `FLE-8` (Expand `Shop → Items` perks), `FLE-9` (High-tier prestige Pip outfits using original anime/pop-culture homages — no unlicensed trademarked IP).
  - **Sprint 3 (`Backlog`):** `FLE-10`, `FLE-11`, `FLE-12` (Gizmo-style school notes → local flashcard/quiz decks with anti-farm Point rules & portable deck codes).
  - **Sprint 4 (`Backlog`):** `FLE-13`, `FLE-14`, `FLE-15` (Separate `Trivia Clash` live speed-to-answer 1v1 mode, kept strictly isolated from `duel.v1`).
  - **Sprint 5 (`Backlog`):** `FLE-16`, `FLE-17`, `FLE-18`, `FLE-19` (Hosted API/DB, production HTTPS challenge links + OG Pip cards + App/Universal Links, Facebook Login + mutual-player friend sync respecting Meta API limits, physical Android/iOS QA).

---

## 3. Coordination & Status Rules

- **Allowed `Status` values:** `PENDING` · `IN_PROGRESS` · `READY_FOR_QA` · `CHANGES_REQUESTED` · `VERIFIED` · `DONE`
- **Mandatory fields:** Every ledger row must specify `Author` (`mango` or `bern`), `Branch`, `Status`, and `Updated` in `YYYY-MM-DD HH:MM +08:00`.
- **Branch discipline:** Keep feature code on its own branch (e.g., `bern`) until QA-verified and merged via PR into `main`. Publish only shared coordination updates to `main` when explicitly approved.
- **Sequential edits:** Update `handoff.md` sequentially across sibling chats/agents so edits do not clobber each other.
- **Defect format:** Every defect includes `ID` (`DEF-001`, …), `Author` (`mango` / `bern`), severity (`P0`/`P1`/`P2`), exact file/line or viewport, repro steps, and expected vs. observed behavior.
- **Bern 3-chat boundaries (`bern`):** Main / Orchestrator scopes & reviews (never skips QA; never commits/pushes without Josh's explicit approval); Implementation Manager builds previews (`BERN/previews/`) + implements assigned slices; QA & Critic is read-only and verifies all gates + edge cases.

---

## 4. Active Milestones by Contributor

### `[mango]` Active Focus (`main`)
- _No active items logged by `mango` yet. Mango's agents: add current work or notes here with `Author: mango`._

### `[bern]` Active Focus (`bern`)
- **Completed & Pushed on `bern` (`bern`):** `FLE-3` (Daily & Session Training Streaks + `DEF-001` fix) — `DONE` (Linear `Done`, committed & pushed to `origin/bern`).
- **Active Milestone (`bern`):** `FLE-20` — Persist login sessions across page refresh & app restart (Linear: `In Progress`, Sprint 1; no visual UI redesign required, pure session persistence + tests).
  - **Scoped Design Spec (`FLE-20`, `bern`):**
    1. **Separate token storage (`mobile/src/data/storage.ts`, `mobile/src/data/storage.web.ts`):** Add `readSession(): string | null` and `writeSession(token: string | null): void` under dedicated key `flexwars.session.v1` (separate from `flexwars.v1` save; never store passwords; graceful fallback if storage is blocked).
    2. **SQLite-persisted loopback sessions (`mobile/scripts/social.cjs`):** Store sessions in `sessions(token TEXT PRIMARY KEY, id TEXT NOT NULL, until INTEGER NOT NULL)` with 7-day TTL (`7 * 24 * 3600000`), expired-row cleanup on requests, explicit `DELETE` on `logout`, and `identity(req)` reading from the `sessions` table. Preserve strict loopback-only host/origin guard (plain HTTP LAN port `4188` stays disabled).
    3. **Auto-restore & cross-tab sync (`mobile/src/app/Social.tsx`, `mobile/App.tsx`):** Export `restoreSession(token)` (reusing `Social.tsx`'s `endpoint` guard). Persist `next?.token ?? null` whenever `connect` updates session. On mount, validate any stored token via `POST /social` (`{ action: "refresh" }`, `Authorization: Bearer <token>`) — restore on `200`, clear stored token on `401`, keep token intact on offline/network error (never infer auth from `registeredHere`). Sync sign-out/sign-in across open browser tabs via the web `storage` event on `flexwars.session.v1`.
    4. **Tests (`mobile/scripts/friends.cjs` + Jest/integration check):** Update `friends.cjs` so reload verifies auto-restored session (stays signed in), explicit `Sign out` clears session and stays signed out across reload, re-signing in via `"Already registered? Sign in"` still works, and an invalid/expired stored token is cleared cleanly on `401`.
  - **Verification gates:** `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build:web`, `npm.cmd run test:web` (all 9 scripts including updated `friends.cjs` and `browser-shell.cjs`).

---

## 5. Shared Task & Defect Ledger

| ID | Author | Branch | Type | Severity | Title / Scope | Owner | Status | Updated (+08:00) | Location / Repro | Resolution / Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `FLE-3` | `bern` | `bern` | Feature | High | Add Daily & Session Training Streaks with bounded Day 2+ bonus (`+10` / `+20` once/day), pure save logic, Train + WebFrame UI, and Jest tests | Main / Orchestrator (`bern`) | `DONE` | `2027-01-02 20:28 +08:00` | `mobile/src/data/profile.ts`, `mobile/src/game/challenge.ts`, `mobile/src/app/ui.tsx`, `mobile/src/app/Train.tsx`, `mobile/src/app/WebFrame.tsx`, `mobile/src/data/profile.test.ts` | Committed and pushed to `origin/bern` after QA Pass 2 passed all gates (`typecheck`, `lint`, `24/24` Jest, `build:web`, `9/9` Playwright `test:web`, `0` new `unslop-anything`, `32/32` viewport checks). Marked `Done` in Linear. |
| `DEF-001` | `bern` | `bern` | Defect | `P1` | `WebFrame` header daily-streak pill overlapped `FLEXWARS` wordmark at `380–390px` (with Back) and `Public` tab at `890px` (3-tab screens) | Main / Orchestrator (`bern`) | `DONE` | `2027-01-02 20:28 +08:00` | `mobile/src/app/WebFrame.tsx:245-268` · Viewports `375`, `380`, `390` (Back), `415` (no Back), `445` (Back), `890` (Battle 3-tab), `980` (Battle 3-tab), `1280` (Light & Dark, `12d` & `100d`) | Verified fixed in QA Pass 2 (`32/32` checks, `0` failures) and shipped with `FLE-3` commit on `origin/bern`. |
| `FLE-20` | `bern` | `bern` | Feature | High | Persist login sessions across page refresh & app restart (separate `flexwars.session.v1` token storage, SQLite `sessions` table in `social.cjs`, auto-restore + cross-tab sync, updated `friends.cjs` test) | Implementation Manager (`bern`) | `PENDING` | `2027-01-02 20:28 +08:00` | `mobile/src/data/storage.ts`, `mobile/src/data/storage.web.ts`, `mobile/scripts/social.cjs`, `mobile/src/app/Social.tsx`, `mobile/App.tsx`, `mobile/scripts/friends.cjs` | Active in Linear (`FLE-20`, Sprint 1, `In Progress`). Ready for Implementation Manager pickup on clean `bern` branch. Keep loopback-only security (`port !== "4188"`), never store passwords or infer auth from `registeredHere`, clear stored token on `401`/`logout`, and update `friends.cjs`. |
