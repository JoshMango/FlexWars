# Local verification

Run commands from `mobile/`. The complete setup and duel fixtures are in the [README](../README.md). The original GitHub checkout was commit `0a83b01`. Project files outside the clone were preserved.

## Supabase web release

The local build passed type checking, lint, 24 Jest tests, the production export and all ten web scripts. The PostgreSQL handler test used a rolled-back transaction. Production Chrome verification covered minimum sign-up lengths, session restoration after reload, a saved fighter name on a second browser, a guest challenge and revocation. The temporary QA account was removed. The two imported challenges retained their active and revoked states. The active preview image matched the source bytes. Native device builds were outside this pass.

## Browser navigation and player logs

These captures use isolated Chrome profiles, fictional players and a local server. From `mobile/`, run `npm run build:web` then `npm run test:web`. Run `node scripts/browser-shell.cjs` to repeat the navigation and guest challenge checks alone. New captures go to `mobile/test-results`.

- [Active bot duel](web-arena.png) and [signed-in portrait](web-profile.png). Change the fighter name and outfit after round one, return to the same round and switch account state.
- [Catalog filter](web-catalog.png) and [item artwork](web-items.png). Filter by name and effect, clear the search and compare tab positions.
- [Incoming defense](web-defense.png) and [outgoing attack](web-attack.png). Finish a link duel from a second browser, check the result from each side, reject an invalid history secret and open the defender's replay.
- [Narrow battle](web-small-battle.png) and [dark Shop](web-dark-shop.png). Phone layouts are simulated browser viewports. This pass covers web only.

Logs describe local practice. An offline code needs the returned result. Older unreported attacks on your defense cannot be reconstructed.

## Challenge my Pip

Results from the shared Expo project with a fresh web export and temporary local accounts. Older entries below describe their own builds.

| Check | Observed result |
| --- | --- |
| npm run typecheck, npm run lint, npm test | Passed. Five Jest suites, 19 tests. |
| npm run build:web, npm run test:web | Passed all eight Chrome scripts including mobile and wide windows, PWA cold reopen, standalone file without network, sound, upgrade, mixed gear and playback modes. |
| Two guests | The sender shared Berry Bounce, switched to Moon Mallow, issued a second link and closed their browser. The recipient reopened the cached first defense offline, canceled account entry, continued as a guest and resumed after opening a competing invite. Both duels used the first outfit and plan. |
| Upgrade | Matching Skill, Basic, Ultimate drew at 0–0. Three assisted answers paid 30 Points once. Two tabs attempted the upgrade. The save showed level 2, 13 HP, 4 Basic damage and zero spendable Points. The same actions won 1–0. The next link carried the recipient’s Tide Scout outfit and level 2. Revocation returned HTTP 410. |
| Spending | Nine perfect Chill sets earned 270. All eight sets were equipped on Pip, all three perks purchased, Pear heart re-equipped, level 2 bought, then the browser reloaded. The bot practice build started at 15 HP with 10 Points left and 270 lifetime. |
| Three local accounts | Checked registration, sign-in, exact lookup, pending and accepted relationships, private and public visibility, removal, blocking, a friend duel and exclusion of an unrelated account from the board. |
| Android | Offline Gradle assembleRelease for x86_64 and arm64-v8a succeeded. The local test APK passed apksigner v2 verification. Installed on a disposable Passakay_API_36 x86_64 AVD at 720 × 1600, density 280, SwiftShader. Airplane mode 1, Wi-Fi 0. |
| iOS | npx expo export --platform ios --max-workers 2 --output-dir test-results/ios emitted a Hermes bundle. No Xcode build, simulator or iPhone run. |

Android checks used scripts/emulator.cjs with install, air, start, tap, stop and shot. The emulator System UI initially stalled and the Android UI hierarchy process exited with status 137. After dismissing the system dialog and waking the emulator, taps and screenshots verified the game. Skipped the opening, used Skill and force-stopped shortly after the tap. On restart round two showed Pip 12 HP, Vesper 8 HP, 2 energy each. Basic Attack and Ultimate won 2–0 and revealed the first crown. Shop opened with Pip and no body selector. A warm malformed flexwars://c/invalid intent showed an error. A cold well-formed token without a configured host showed a browser recovery message. The 3D scene took longer than the HUD to appear under software rendering.

Android APK SHA-256 D31BD1453CF466DA8A0C181364F31F23E2654289B94E612F4F59C19105E486C1. Local test signing only.

[Android intro](pip-opening-android.png) · [Arena](pip-arena-android.png) · [Resumed round](pip-resume-android.png) · [Crown](pip-result-android.png) · [Shop](pip-shop-android.png) · [Warm link](pip-invalid-android.png) · [Cold link](pip-cold-android.png)

[Desktop](pip-desktop.png) · [Mobile web](pip-battle.png) · [Share](pip-share.png) · [Card](pip-card.png) · [Invite](pip-invite.png) · [Draw](pip-first.png) · [Upgrade](pip-upgrade.png) · [Rematch](pip-rematch.png) · [Victory](pip-second.png) · [Shop](pip-shop.png) · [Friends](pip-friends.png) · [Board](pip-board.png)

Limitations include no physical phones, verified HTTPS associations, hosted backend, real provider authentication, external sharing, cross-device account progress or server-authoritative results. The local server validates snapshot structure but cannot prove purchases or training totals. The browser revision guard passed the two-tab scenario. It is not a transactional ledger. All eight sets were visually checked from the front. Full pose-by-pose clipping tests for every mix are outstanding.

## Animated guest opening

[Android](sky-android.png) · [First strike](sky-ring-android.png) · [Topic choice](sky-choice-android.png) · [Rematch checkpoint](sky-power-android.png) · [Mobile web](sky-web.png) · [Desktop](opening-wide.png) · [Landscape](opening-landscape.png) · [Training](opening-question.png) · [Dark lightweight view](opening-quiet.png)

TypeScript, ESLint, all 14 Jest tests and six Chrome scripts passed. The browser checks cover returning guests, a local sign-up, a reload with sign-in required for Social, logout, offline direct links, and replay against an unchanged save. The audio check observes browser playback events for the logo and camera movement after a gesture. With mute, reduced motion and lightweight graphics enabled, a Colors lesson completed without playback events. Physical speakers and physical phones remain untested. Expo exported the iOS bundle on Windows. No iOS device run.

The local APK passed v2 signature verification with SHA-256 `329954F17459F515D8B9FB8A7982854503F873768E21B369A04A21299BC99807`. A temporary x86_64 API 36 emulator ran at 720 × 1600 and 280 dpi with airplane mode on and Wi-Fi off. Android System UI stalled during initial boot and was restarted. The first render exposed incorrect sky colors, corrected by using leading zeros on SVG gradient offsets. The installed rebuild showed the title, first attack and Trivia lesson. A force-stop and restart restored the rematch. Leaving the lesson exposed an audio cleanup crash. After moving cleanup ahead of Expo's native player release, the emulator reached the [catalog with 15 gold](sky-catalog-android.png). The final automated skip and relaunch result was unavailable after the session ended.

## Web upgrade and discovery

[Five-tab navigation](light-battle-web.png) · [Replay the tutorial](menu-web.png)

The upgrade check in `scripts/upgrade.cjs` reproduces a cache-first root page with two clients open. Chrome reached the catalog through play.html, activated the new worker, replayed the guided lesson after saving a battle round and opened Social and Battle while offline. The guest data matched the snapshot taken before replay.

## Catalog, first visit and Social

[Welcome](welcome-android.png) · [Rematch checkpoint](boost-android.png) · [Catalog](catalog-android.png) · [Battle](animal-android.png) · [Orbit](orbit-android.png) · [Chibi](berry-web.png) · [Mixed outfit](tall-web.png) · [Ultimate](burst-web.png) · [Local friends](friends-web.png)

The new test APK has SHA-256 `E14BB6A957A12A5E66606ECC659B9EFE83D068403C18023C24D808C895C0A09C`. The two-architecture build passed Android v2 signature verification. The API 36 x86_64 emulator ran in airplane mode with Wi-Fi off at 720 × 1600 and 280 dpi. The emulator’s System UI stalled during startup. After restarting that component the game ran the assisted trivia route. The rematch reopened after force-stop with 30 XP and 6 power. The catalog showed 15 gold. Equipping Moon Mallow changed the next exhibition and a swipe moved the camera around both fighters. The [Ultimate](ultimate-cat-android.png) led to a [2–0 win and one crown](cat-win-android.png).

TypeScript and ESLint passed. Jest passed 14 tests in four suites. All four scripts in `npm run test:web` passed in isolated Chrome profiles, including a restart before the tutorial rematch, trying on a locked collection, buying with earned gold, removing and mixing parts, all body selectors, orbit, rematch and power practice. The offline test now checks eight bundled WAVs and three fonts. Two test accounts in an in-memory SQLite directory exercised login, exact username and UID search, request acceptance, sharing a defense, playing a friend and removal. No external login, cloud, or contact graph was used. Expo exported the iOS bundle. Real phones and speaker output remain untested. Earlier evidence below applies to the indicated builds.

## Full-screen battle and daylight update

[Light on Android](hud-android.png) · [Menu](menu-android.png) · [Charge and cooldown](hud-round-android.png) · [Victory](hud-win-android.png) · [Cold restart](hud-return-android.png) · [Dark rematch](hud-night-return-android.png) · [Train](hud-train-android.png) · [Create](hud-create-android.png)

[Light on web](light-battle-web.png) · [Dark on web](battle-web.png) · [Landscape](landscape-web.png) · [Menu](menu-web.png) · [Desktop](desktop-battle.png) · [Tablet](tablet.png)

The earlier daylight development APK in `builds/FlexWars-0.1.0.apk` has SHA-256 `8EA024BCBF49897FB71E6DD46AF9D9BAEB78DCD36BDE30C46854B3F0A720A7A9`. The dual-ABI Gradle build and v2 signature check passed. The API 36 emulator below reported a System UI stall during startup. For the completed run the disposable emulator used a 720 × 1600 display at 280 dpi and the system UI restarted. With airplane mode on and Wi-Fi off, the installed bundle opened in light mode. The menu opened and resumed play. Skill, Basic Attack and Ultimate produced a 2–0 victory and the first crown. After a force-stop and cold start, the UI dump matched the saved result and recap. Rematch, switching to Dark via the menu, opening Train and Create and a second cold start preserved Dark.

The browser checks verified the full canvas and visible move and menu targets at 390 × 844, 360 × 640 and 812 × 375. Chrome completed both gameplay and offline suites with the new screens. TypeScript, ESLint and all 11 Jest checks passed. Expo exported the iOS bundle. No iOS runtime was available. The local preview served the current JavaScript bundle. The server listen arguments for the separate PC and LAN ports were checked with a stub. No LAN server was started in that check.

## Automated checks

- `npm run typecheck` passed with strict TypeScript.
- `npx eslint src App.tsx scripts --no-cache` passed after escaping an apostrophe in JSX and importing Buffer explicitly in the offline sound generator.
- `npm test` passed 11 tests in three Jest suites. The tests cover legal plans, mirrored results, simultaneous KO, cooldown, guard, passive reuse, 24 unique trivia prompts, 300 generated sets, deadline expiry, interrupted saves, replay consistency, duplicate reward inputs, one-time gold purchase and malformed defense codes, replay imports for earlier defenses and duplicate result codes.
- `npx expo export -p web --max-workers 2` and `node scripts/ui.cjs` passed in local headless Chrome. The test fulfills browser requests from the export and uses a disposable profile. It verifies both opening orders, all sets, an incorrect answer, partial set reload, all four playback paths producing equal round logs, cosmetics and preview, replay, a copied defense, and draw and loss on the lightweight renderer. The browser screenshots are 390 × 844. The lightweight test also uses 360 × 640.
- [Battle](battle-web.png) · [Victory](victory-web.png) · [Training](train-web.png) · [Create](create-web.png) · [Ultimate](ultimate-web.png)

## Earlier Android builds

Tested with Android SDK emulator 37.1.11.0 on Windows, AVD Passakay_API_36, model sdk_gphone64_x86_64, Android API 36, 1080 × 2400 at 420 dpi, SwiftShader. The temporary session used `-read-only -no-snapshot -no-window -no-audio`. The game used the embedded JavaScript bundle. Airplane mode was on and Wi-Fi off. No Metro connection was required.

The Gradle command in the README produced the two-ABI APK. Android SDK apksigner verified the v2 development signature. Archive inspection found libreactnative.so in arm64-v8a and x86_64, four WAV files and the Android bundle. Only x86_64 was exercised. The earlier APK had SHA-256 `94ED25E50C90044E29037857BE234454052BC5BEFA03D0D24BBFBE3BACA62FC7`.

On the first working x86_64 build, Skill → Basic Attack → Ultimate ended 2–0, with a crown. Quick answers Roots, 21 and 29 paid 30 XP and 15 gold. The guest bought Solar shades and equipped the crown. The subsequent dual-ABI build retained the result and showed the entire three-round recap. The earlier launch crash in the monolithic Three.js build was resolved by changing Metro module resolution.

The rapid text entry check saved Kiwi and Monsoon, force-stopped the application and matched both names on relaunch. Rematch used the saved coat, crown, shades and fighter name. The theme APK retained that guest through installation. Light mode persisted through a second force-stop and cold launch in airplane mode. The 2× rematch produced the same 2–0 result and no second crown. Both themes also survived reload in the web tests.

For the reverse order, the disposable emulator started with a clean guest on the theme APK. The Android UI inspector timed out during the first timed question, so the successful repeat used direct taps. The [perfect Quick set](perfect-android.png) paid 30 XP and 15 gold. [The following exhibition](training-first-android.png) finished 2–0 with the first crown and all 15 gold still present.

| Android capture | What to inspect |
|---|---|
| [Dark](rematch-android.png) and [Light](light-battle-android.png) | Same custom fighter, different appearance setting |
| [Settings](settings-android.png) | Appearance and playback controls |
| [Train](light-train-android.png) and [Quick feedback](perfect-android.png) | Set choices and a perfect receipt |
| [Create](light-create-android.png) and [Ultimate](ultimate-android.png) | Saved cosmetics and custom signature |
| [First exhibition](victory-android.png) and [rematch](second-android.png) | First crown, recap and subsequent victory |

## Return-code build

On the later two-ABI APK, the same Android guest retained the previous 2–0 result and 15 gold. The emulator rejected a truncated FR1 code and imported the full test fixture for Rae against Pip. [The resulting replay](inbox-android.png) showed Pip winning 2–0 from the defender's viewpoint with 15 gold unchanged. Chrome exercised the full challenge-to-return flow, saved the [lightweight replay](defense-web.png), reloaded and opened it from the inbox. The tests used local fixtures and no messages were sent. The screenshot script writes to ignored test-results by default. Use `node scripts/ui.cjs --evidence` to refresh tracked images.

## Installable and portable web builds

`npm run build:web` and `npm run test:web` passed in Chrome on Windows. The browser tests used temporary profiles and local assets. In addition to the full game flow, the PWA test checked the manifest and Chrome installability diagnostics, then shut down the HTTP server, disconnected Chrome and opened the app in a fresh tab. The saved first round resumed. The test completed the exhibition, equipped the crown, renamed the fighter, completed a perfect Chill set and reopened the saved light theme. Three bundled fonts and four WAVs were cached. A ranged request returned the expected eight bytes.

The single-file build opened via a file URL with networking disabled, survived a reload after the first round and finished with the crown without any HTTP requests. With browser storage deliberately blocked, a session-only warning appeared and training remained playable.

[Desktop battle](desktop-battle.png) · [Desktop training](desktop-train.png) · [Desktop studio](desktop-create.png) · [Tablet viewport](tablet.png) · [Phone viewport offline](offline-phone.png)

These are browser viewport checks. Installing a home-screen shortcut on a physical phone, playing over a physical Wi-Fi network, and testing Safari remain unverified.

## Platform limits

No physical Android phone, iPhone, iOS simulator or App Store build was tested. Emulator frame rate does not establish performance on phones. Audio files are bundled and playback is wired, but speaker output, interruption behavior and mixing need listening tests. Two-device delivery, remote result synchronization, a web guest invitation route and store distribution are outside the locally verified flow.
