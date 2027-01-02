# FlexWars Shared Handoff Board

Single shared coordination board for all agents and contributors working on **`JoshMango/FlexWars`**.

- **Canonical location:** `handoff.md` (repo root, published on `main` and synced to feature branches)
- **Last updated:** `2027-01-03 03:05 +08:00` (`mango`, `main`)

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
  - [mango · mango-public-schema] Vercel accesses nine Supabase PostgreSQL tables in `public` using the server-only role. Keep RLS enabled and Data API grants revoked. Local SQLite remains available for development. See [database operations](docs/DATABASE.md).
- **Verification commands (from `mobile/`):**
  - `npm run typecheck` · `npm run lint` · `npm test` · `npm run build:web` · `npm run test:web`
  - On Windows PowerShell 5.1, use `npm.cmd`, `;` instead of `&&`, and check `$LASTEXITCODE`.
- **Browser update (`mango`, `main`, 2027-01-03 03:05 +08:00)** — The current ledger below supersedes the earlier roadmap statuses. Sprint 1 training, Sprint 3 quiz and deck sharing, and Sprint 4 rules passed. Defense alerts, deck editing and Clash each have native work left. Web layouts passed at 390 and 1280 px, and Clash controls also fit 320×568, 375×667 and 844×390 with reduced motion, sound off and Lite graphics.
- **Linear Roadmap (`bern`, Team `FlexWars` / `FLE`, Project `FlexWars — Vision Roadmap` / `P-FLE-1`):**
  - **Sprint 1 (`Todo` / `Done`):** `FLE-2` (3 web demo bugs: SVG `scale(Infinity)`, missing secondary 3D Pip previews, Catalog row-3 grid gap — **`DONE` on branch `bern-fle-2`, PR #4**), `FLE-3` (Daily & Session Training Streaks — **`DONE`, merged PR #1**), `FLE-4` (Expand offline trivia/math/puzzle packs & align IQ Points copy), `FLE-5` (Unread defense log notifications & native log parity), `FLE-20` (Persist login sessions across page refresh & app restart — **`DONE`, merged PR #2**).
  - **Sprint 2 (`Backlog`):** `FLE-6` & `FLE-7` (Genshin-style General Level + 3 individual skill tracks `pip.v3` + `Level Up` UI), `FLE-8` (Expand `Shop → Items` perks), `FLE-9` (High-tier prestige Pip outfits using original anime/pop-culture homages — no unlicensed trademarked IP).
  - **Sprint 3 (`Backlog`):** `FLE-10`, `FLE-11`, `FLE-12` (Gizmo-style school notes → local flashcard/quiz decks with anti-farm Point rules & portable deck codes).
  - **Sprint 4 (`Backlog`):** `FLE-13`, `FLE-14`, `FLE-15` (Separate `Trivia Clash` live speed-to-answer 1v1 mode, kept strictly isolated from `duel.v1`).
  - **Sprint 5 (`In Progress` / `Backlog`):** `FLE-16` (`In Progress` — hosted Supabase Postgres web migration shipped by `mango` in `3a61936`; server-authoritative anti-cheat & native sync remaining), `FLE-17` (production HTTPS challenge links + OG Pip cards + App/Universal Links), `FLE-18` (Facebook Login + mutual-player friend sync respecting Meta API limits), `FLE-19` (physical Android/iOS QA), `FLE-21` (Historical battle replay system — deterministic archive, unified history & 3D playback controls).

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
- [mango · main] FLE-4, FLE-11, FLE-12 and FLE-13 verified. Browser portions of FLE-5, FLE-10 and FLE-14 verified. Coordinate native follow-ups with bern. The catalog layout, canvas resize and Shop tab lifetime overlap PR #4. Reconcile that branch before merging. FLE-15 and server-verified Points are separate work.
- [mango · mango-public-schema] The nine game tables moved to `public` with server-only access. FLE-16 remains open for server validation and native sync. [Linear](https://linear.app/flexwars/team/FLE/all) tracks Sprints 1–5 as project milestones.
- [mango · mango-supabase] PRs #1, #2 and #3 merged into main. The hosted web backend uses Supabase PostgreSQL. Sessions now store digests. Browser guests remain local and signed-in saves are scoped by UID.

### `[bern]` Active Focus (`bern-fle-2`)
- **Merged into `main` (`bern`):** PR #1 (`FLE-3`), PR #2 (`FLE-20`), PR #3 (`docs/supabase-erd-options.md`).
- **Completed & Opened as PR #4 (`bern-fle-2` → `main`):** `FLE-2` (Fix 3 web demo bugs: SVG `scale(Infinity)`, missing secondary 3D Pip previews, Catalog row-3 grid gap) — `DONE` (commit `5afcf89`, Linear `Done`, `https://github.com/JoshMango/FlexWars/pull/4`).
- **Next queued Sprint 1 candidates (`bern`):** `FLE-4` (expand offline trivia/math/puzzle packs & align IQ Points copy) or `FLE-5` (unread defense log notifications & native log parity).

---

## 5. Shared Task & Defect Ledger

| ID | Author | Branch | Type | Severity | Title / Scope | Owner | Status | Updated (+08:00) | Location / Repro | Resolution / Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| FLE-4 | `mango` | `main` | Feature | High | Training | mango | DONE | `2027-01-03 03:05 +08:00` | Browser | 48 unique prompts, four arithmetic operations and ascending or descending rules. Offline Quick, Chill and Memory passed. Retained Points across pages. |
| FLE-5 | `mango` | `main` | Feature | High | Defense Log | mango | IN_PROGRESS | `2027-01-03 03:05 +08:00` | Browser | Web badge, per-row read state, automatic defender playback and reload passed at 390 and 1280 in both themes. Native Fight record parity remains. |
| FLE-10 | `mango` | `main` | Feature | High | Study decks | mango | IN_PROGRESS | `2027-01-03 03:05 +08:00` | Browser | Browser notes, CRUD, 12 decks × 40 cards, offline reopen and account-local storage verified. Native SQLite editor and force-stop QA remain. |
| FLE-11 | `mango` | `main` | Feature | High | Flashcards and quizzes | mango | DONE | `2027-01-03 03:05 +08:00` | Browser | Three-answer receipts verified on reload. One reward per prompt per local day, 60 Points maximum. Local checks only. |
| FLE-12 | `mango` | `main` | Feature | High | SD1 and optional providers | mango | DONE | `2027-01-03 03:05 +08:00` | Browser | Validated import, manual export, malformed and oversized inputs and explicit provider stubs tested. No paid model or community endpoint enabled. |
| FLE-13 | `mango` | `main` | Feature | High | triviaClash.ts | mango | DONE | `2027-01-03 03:05 +08:00` | Browser | Deterministic 3 HP, 5 rounds, 10 seconds. Tests cover speed, misses, ties, timeout, KO and replay. Standard duel.v1 untouched. |
| FLE-14 | `mango` | `main` | Feature | High | Battle → Clash | mango | IN_PROGRESS | `2027-01-03 03:05 +08:00` | Browser | Web bot, both strikes, skip, KO, rematch and zero save writes verified in Playwright. Native and unslop-anything verification remain. Local layout prototype kept outside contributor files. |
| WEB-QA | `mango` | `main` | Feature | High | Browser preflight | mango | DONE | `2027-01-03 03:05 +08:00` | Browser | npm run check:web passed TypeScript, lint, 43 Jest tests, export and all 12 web scripts. Keep light default and charcoal dark mode with mint actions. Verify again before each deployment. |
| WEB-SCHEMA | `mango` | `mango-public-schema` | Infrastructure | High | Move game tables and require shared handoff updates | mango | DONE | `2027-01-03 02:28 +08:00` | `hosting/postgres.cjs`, `supabase/migrations/`, `AGENTS.md` | Deployed compatible API in `020b269`, applied migration `20270102182714` and verified 9 original table IDs, 17 indexes and 8 foreign keys. RLS and Data API isolation checks, rollback API tests and isolated Chrome save recovery passed. No test accounts remain. Follow AGENTS.md §15 for every session. |
| `FLE-3` | `bern` | `bern` | Feature | High | Add Daily & Session Training Streaks with bounded Day 2+ bonus (`+10` / `+20` once/day), pure save logic, Train + WebFrame UI, and Jest tests | Main / Orchestrator (`bern`) | `DONE` | `2027-01-02 20:28 +08:00` | `mobile/src/data/profile.ts`, `mobile/src/game/challenge.ts`, `mobile/src/app/ui.tsx`, `mobile/src/app/Train.tsx`, `mobile/src/app/WebFrame.tsx`, `mobile/src/data/profile.test.ts` | Committed and pushed to `origin/bern` after QA Pass 2 passed all gates (`typecheck`, `lint`, `24/24` Jest, `build:web`, `9/9` Playwright `test:web`, `0` new `unslop-anything`, `32/32` viewport checks). Marked `Done` in Linear. |
| `DEF-001` | `bern` | `bern` | Defect | `P1` | `WebFrame` header daily-streak pill overlapped `FLEXWARS` wordmark at `380–390px` (with Back) and `Public` tab at `890px` (3-tab screens) | Main / Orchestrator (`bern`) | `DONE` | `2027-01-02 20:28 +08:00` | `mobile/src/app/WebFrame.tsx:245-268` · Viewports `375`, `380`, `390` (Back), `415` (no Back), `445` (Back), `890` (Battle 3-tab), `980` (Battle 3-tab), `1280` (Light & Dark, `12d` & `100d`) | Verified fixed in QA Pass 2 (`32/32` checks, `0` failures) and shipped with `FLE-3` commit on `origin/bern`. |
| `FLE-20` | `bern` | `bern-fle-20` | Feature | High | Persist login sessions across page refresh & app restart (separate `flexwars.session.v1` token storage, SQLite `sessions` table in `social.cjs`, auto-restore + cross-tab sync, updated `friends.cjs` test) | Main / Orchestrator (`bern`) | `DONE` | `2027-01-02 20:44 +08:00` | `mobile/src/data/storage.ts`, `mobile/src/data/storage.web.ts`, `mobile/scripts/social.cjs`, `mobile/src/app/Social.tsx`, `mobile/App.tsx`, `mobile/scripts/friends.cjs` | Committed (`a73d8e1`) and pushed to `origin/bern-fle-20` (isolated off `main`), opened PR #2 (`https://github.com/JoshMango/FlexWars/pull/2`), and marked `Done` in Linear. QA Pass (`2027-01-02 20:40 +08:00`) passed all gates (`typecheck`, `lint`, `24/24` Jest, `build:web`, `9/9` Playwright `test:web`, `0` new `unslop-anything`, plus live Playwright verification of SQLite server-restart persistence, cross-tab sign-in/out sync, `503`/offline token preservation, `401` token deletion, LAN `:4188` isolation, and zero stored passwords). |
| WEB-DB | `mango` | `mango-supabase` | Feature | High | Integrate PRs #1 and #2 and migrate web storage to Supabase | mango | DONE | `2027-01-02 21:41 +08:00` | `hosting/`, `api/game.js`, `mobile/src/data/cloud.ts` | Verified source data, app role permissions, live link and image, PostgreSQL rollback test and live cross-browser save restoration, 24 unit tests and all ten web scripts. Guest and native saves stay local. |
| `FLE-2` | `bern` | `bern-fle-2` | Bug | High | Fix 3 web demo bugs: SVG `scale(Infinity)` transforms, missing 3D Pip in secondary preview canvases (`Shop → Items`, `My Pip → Design`, `My Pip → Level Up`), and `Shop → Catalog` row-3 grid gap | Main / Orchestrator (`bern`) | `DONE` | `2027-01-03 01:15 +08:00` | `mobile/src/arena/Arena.tsx`, `mobile/src/arena/Cloudscape.tsx`, `mobile/src/arena/Daybreak.tsx`, `mobile/src/arena/Fiber.web.ts`, `mobile/src/app/Catalog.tsx`, `mobile/App.tsx` | Committed (`5afcf89`) and pushed to `origin/bern-fle-2`, opened PR #4 (`https://github.com/JoshMango/FlexWars/pull/4`), and marked `Done` in Linear. QA Pass (`2027-01-03 01:12 +08:00`) passed all gates (`typecheck`, `lint`, `24/24` Jest, `build:web`, `10/10` Playwright `test:web`, `0` new `unslop-anything`, native `Fiber.ts` untouched, plus independent Light/Dark Playwright probe across `1280×800`, `1050×800`, `375×812` verifying 0 SVG errors, visible secondary 3D previews, `<Lite>` fallback on `webglcontextlost`, and left-aligned row-3 Catalog grid). |
