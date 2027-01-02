# FlexWars Shared Handoff Board

Single shared coordination board for all agents and contributors working on **`JoshMango/FlexWars`**.

- **Canonical location:** `handoff.md` (repo root, published on `main` and synced to feature branches)
- **Last updated:** `2027-01-02 20:15 +08:00` (`bern`)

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
  - **Sprint 1 (`Todo` / `In Progress`):** `FLE-2` (3 web demo bugs: SVG `scale(Infinity)`, missing secondary 3D Pip previews, Catalog row-3 grid gap), `FLE-3` (Daily & Session Training Streaks — **active on branch `bern`**), `FLE-4` (Expand offline trivia/math/puzzle packs & align IQ Points copy), `FLE-5` (Unread defense log notifications & native log parity).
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
- **Milestone (`bern`):** `FLE-3` — Add Daily & Session Training Streaks with bonus motivation (Linear: `In Progress`, Sprint 1; code lives on branch `bern` only, NOT on `main`).
- **Scoped Design Spec (`bern`):**
  1. **Save model (`mobile/src/data/profile.ts`, `mobile/src/game/challenge.ts`):** Additive optional `streak?: { days: number; bestDays: number; lastDay: string; answers: number; bestAnswers: number; bonusDay?: string }` on `Save` (`schema: 2`, safely normalized in `migrate()`), plus optional `bonus?: number` on `Receipt`.
  2. **Pure streak rules (`mobile/src/data/profile.ts`):** Deterministic local `YYYY-MM-DD` from `now: number` (`localDay`, `activeDailyStreak`). Answer streak increments per correct answer and resets to `0` on wrong/timeout. Daily streak increments atomically on task 3 (`score > 0`); `0/3` does not extend streak.
  3. **Bounded daily bonus (preserves Day-1 fixtures):** Day 1 = `0` bonus (keeps `profile.test.ts` = `30` pts & `scripts/pip.cjs` = `270` pts unchanged); Day 2–6 = `+10` once/day; Day 7+ = `+20` once/day, settled atomically into `lifetime`, `points`, and `receipt.bonus`.
  4. **UI (`mobile/src/app/ui.tsx`, `mobile/src/app/Train.tsx`, `mobile/src/app/WebFrame.tsx`):** Crisp 24×24 vector `flame` icon; Train lobby streak summary card; active-set live answer-streak pill (`answers >= 2`) + completion/history bonus readout; WebFrame header streak badge with its own responsive guard (`width >= 980 || (phone && width >= (back ? 445 : 415))`).
  5. **Tests (`mobile/src/data/profile.test.ts`):** Deterministic Jest coverage for Day 1/2/7 bonuses, once-per-day cap, gap-day reset, `0/3` handling, answer streak reset, and legacy save normalization.
- **Verification gates:** `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build:web`, `npm.cmd run test:web`, and `unslop-anything` (`0` new findings).

---

## 5. Shared Task & Defect Ledger

| ID | Author | Branch | Type | Severity | Title / Scope | Owner | Status | Updated (+08:00) | Location / Repro | Resolution / Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| `FLE-3` | `bern` | `bern` | Feature | High | Add Daily & Session Training Streaks with bounded Day 2+ bonus (`+10` / `+20` once/day), pure save logic, Train + WebFrame UI, and Jest tests | Implementation Manager (`bern`) | `READY_FOR_QA` | `2027-01-02 20:15 +08:00` | `mobile/src/data/profile.ts`, `mobile/src/game/challenge.ts`, `mobile/src/app/ui.tsx`, `mobile/src/app/Train.tsx`, `mobile/src/app/WebFrame.tsx`, `mobile/src/data/profile.test.ts` | QA Pass 1 passed all automated gates (`typecheck`, `lint`, `24/24` Jest, `build:web`, `9/9` Playwright `test:web`, `0` new `unslop-anything` findings) and flagged `DEF-001`. Implementation Manager fixed `DEF-001` in `WebFrame.tsx`, re-ran `typecheck`, `lint`, `test`, `build:web`, and verified zero overlap across `380`, `390`, `415`, `445`, `890`, `980px`. Ready for QA Pass 2 on branch `bern`. |
| `DEF-001` | `bern` | `bern` | Defect | `P1` | `WebFrame` header daily-streak pill overlapped `FLEXWARS` wordmark at `380–390px` (with Back) and `Public` tab at `890px` (3-tab screens) | Implementation Manager (`bern`) | `READY_FOR_QA` | `2027-01-02 20:15 +08:00` | `mobile/src/app/WebFrame.tsx:245-268` · Viewports `380×812`, `390×844`, `890×700` (Light & Dark) | Fixed in `WebFrame.tsx` by giving the streak pill its own stricter width guard (`width >= 980 \|\| (phone && width >= (back ? 445 : 415))`) while keeping Points on `width >= 890 \|\| (phone && width >= 380)`. Measured with `12d` streak + `310` Points: hidden at `380`/`390` (Back) and `890` (Battle 3-tab); visible with +48.7px to +64.7px clearance at `415`/`445` and +34.8px at `980`. Pending QA Pass 2 verification. |
