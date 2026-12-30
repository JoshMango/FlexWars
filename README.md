# FlexWars

**Intelligence is the ultimate flex.** Train in short puzzle sets, personalize a raincoat-wearing pear called Pip, then take on Vesper in three rounds. The original concept linked correct answers to combat moves. The current game separates training, creation and battle. You can fight immediately.

The playable local prototype lives in [mobile](mobile). See [engineering notes](SKILLS.md), [development instructions](AGENTS.md) and [verification](evidence/README.md). No registration, API keys, paid models or hosted services are needed to play.

[Opening on Android](evidence/sky-android.png) · [Opening on web](evidence/opening-wide.png) · [Web catalog](evidence/desktop-catalog-web.png) · [Android catalog](evidence/catalog-android.png) · [Android battle](evidence/animal-android.png) · [Camera orbit](evidence/orbit-android.png) · [Social](evidence/friends-web.png) · [Desktop battle](evidence/desktop-battle.png) · [Menu](evidence/menu-web.png) · [Victory](evidence/hud-win-android.png)

## What’s new

- **Guest opening.** Every guest launch begins in the clouds, even after a previous visit or when using a web link. Tap your fighter to replay the spin and logo sound. Some browsers require a tap before playing audio. The speaker button changes the saved sound preference. Skip tutorial goes straight to the requested destination, or Battle by default. A local sign-up or successful sign-in remembers this installation for future launches. Sign out to restore the guest opening. This preference cannot sign you in.
- **Tutorial.** Try a one-round practice hit, choose Trivia, Math or Colors, then try the same hit with the extra power from three assisted questions. Completing the set saves 30 XP and 15 gold once. After a restart at that checkpoint, choose Resume tutorial. Skipping or finishing closes the reward opportunity. Later tours are practice only. Use **☰ → Play tutorial** to practice the intro again without changing your guest or earning another payout. Reopen **Train → Power practice** to see 1 extra damage per 10 XP up to 12 total. Exhibition and friend rules stay equal.
- **Catalog** or **Create → Open catalog.** Pick one of eight original collections or combine individual pieces. Tap the selected piece again to take it off. Choose Body to use Pip, chibi, animal, or a short, medium or tall girl or boy. Four sets are free. Try the others before buying with earned gold. Purchases unlock all six pieces. The crown and Solar shades cover head and face pieces. Return to the studio for names, colors and the Ultimate preview. Active duels and saved snapshots keep their starting look.
- **3D view.** Drag across the fighters or the catalog preview to orbit and tilt. Tap ↻ Drag to rotate to face the arena again. The turn-based actions move the fighters through the ring automatically. In lightweight mode the simplified vector art omits custom body and clothing meshes. Silent mode and reduced motion are in Settings.
- **Social.** On the PC loopback server, use Social → Create account. Choose a test username and a unique test password. Try two separate browser profiles. Search by exact username or UID, send a request, then refresh and accept on the second account. In Fight record, save a defense. Choose Share defense with friends in Social, then refresh on the other profile to play against it. Each local session lasts up to an hour and ends on page reload. Progress is still tied to the guest on that device.
- The test directory is local to this PC. The LAN preview, standalone HTML and default phone build support manual defense codes without credentials. No external social providers, contact imports, verified online results or cloud saves are enabled.

## Play in a browser

The browser and Android editions share the Expo game, 3D fighters, combat resolver, training sets, equipment, replay inbox, light and dark appearances, and sound effects. Battle fills the viewport. Health, energy and the opponent’s intent sit above the fighters. Tap a circular move below them to act. The floating tabs move to the top on wide screens. Very short landscape windows put them in the menu.

From a fresh checkout, use Node 22.17 or later in the 22.x line and run the following commands. No Android SDK is needed for the web build.

```powershell
cd mobile
npm ci
npm run build:web
npm run serve:web
```

Open [FlexWars locally](http://127.0.0.1:4187/) on this computer. Open ☰ → Settings and wait for **Ready for offline play**. Use **Install FlexWars** if your browser offers it. The browser stores your progress locally. Refresh the page after a build. If the old three-tab game keeps appearing, open [the current catalog](http://127.0.0.1:4187/play.html?view=catalog) on the same origin to bypass the previous offline cache. This keeps your guest. After the guest opening, other direct links open [the tutorial](http://127.0.0.1:4187/play.html?view=tutorial), [Battle](http://127.0.0.1:4187/play.html?view=battle), and [Social](http://127.0.0.1:4187/play.html?view=social). In web Settings, use **Test sound** to check audio with Silent mode off.

- **Standalone file** — Open `builds/FlexWars.html` in a desktop browser. This copy embeds the game, fonts and effects. It works without the server. A browser may restrict saving from local files. Keep the file at the same path when updating.
- **Phone on the same Wi-Fi** — In the project root double-click `Play on phone.cmd` on Windows, or run `npm run serve:web -- --lan` in `mobile`. Open the printed network URL on your phone. LAN mode uses port 4188 so the PC preview can stay open on 4187. Only use a trusted network. Anyone able to reach that port can play the exported game. Keep the server running for this mode and stop it with Ctrl+C. A plain HTTP network address is for testing. Use a secure origin for installable offline play.
- **Restart on Windows** — Double-click `Play on PC.cmd` after building. The program prints the local address. Use the same browser, address and port to return to the same guest. Browser profiles, the portable file, LAN addresses and the installed Android app have independent saves.

The exported site lives in `mobile/dist` and expects a dedicated web origin at its root. The PC server exposes the web output and the local Social test API. LAN mode serves static game files only. No public site is deployed. Both outputs are generated locally and excluded from Git.

## Launch on Android

Install Node 22, Android Studio with SDK 36 and JDK 17. Set ANDROID_HOME, point JAVA_HOME at JDK 17, and put platform-tools on PATH. Use a running emulator or a USB debugging device. Initial package and native builds require internet access. On Windows PowerShell use npm.cmd and npx.cmd if script execution is disabled.

```powershell
cd mobile
npm ci
npm run android
```

For an offline test use the following commands with a 64-bit Android phone or x86_64 emulator. Drop the unused ABI to shorten a single-device build. The generated release variant uses a development signing key and is for local testing only.

```powershell
npx expo prebuild --platform android --no-install
cd android
$env:NODE_ENV = "production"
.\gradlew.bat :app:assembleRelease "-PreactNativeArchitectures=x86_64,arm64-v8a" --max-workers=3 "-Dorg.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=1024m"
adb install -r app\build\outputs\apk\release\app-release.apk
adb shell am start -n com.joshmango.flexwars/.MainActivity
cd ..
```

On macOS with Xcode use `npm run ios`. For a browser development session with live updates use `npm run web`. Uninstalling the app or clearing browser storage erases the local guest.

## The first minute

- **Battle** opens on the exhibition after the tour. Read the incoming attack. Try Skill, Basic Attack, Ultimate. Watch the two front shots, tap 2× or skip. The first completed exhibition awards one wearable crown regardless of outcome.
- **Train** offers three tasks per set. Quick includes trivia, arithmetic and an explicit number rule, each with 20 seconds. Chill asks for the odd tile. Memory lets you study and hide a code. Correct answers earn 10 XP and 5 gold each on completion. A perfect set gives 30 XP and 15 gold.
- **Create** changes the name, coat, crown, shades, Ultimate name, effect and color. Solar shades cost 15 in-game gold once. Preview is cosmetic. A match already in progress keeps its starting build. Tap Rematch after customizing.
- **Fight record** is in the top-right ☰ menu in Battle and under the clock icon in Train and Create. Open past results and replays, check achievements, choose three defense moves and save a snapshot. Share its FW1 code through the device share sheet. A friend can paste it in Fight record to challenge the saved defense offline.
- **Defense inbox** lets you see how a friend played against your fighter. After a challenge, the challenger can share the FR1 result code under the recap. Paste it into Fight record, tap Save defense replay and open it from the inbox. The defending fighter appears on the left. The app keeps the last 10 distinct defense snapshots and up to 20 imported replays. The same builds and moves produce one inbox entry. Codes are unverified, and imported replays cannot change rewards or win counts.
- **☰ → Settings → Appearance** opens the theme controls from Battle. New guests start with a daylight arena and light menus. Dark mode changes the backdrop to sunset. Saved preferences and fighter colors survive restarts. Settings also includes a rules guide, 2× playback, silent mode, reduced motion and lightweight vector graphics.

## Combat

These are playtest defaults for `duel.v1`. The supplied design files ended before the linked damage tables. Both fighters start with 12 HP, 0 of 4 energy and one automatic Reversal. Both actions resolve from the same pre-round state, including on knockout. Guard lasts only that round. Higher remaining HP wins after round three. Equal HP, including simultaneous knockouts, is a draw.

| Move | Damage | Guard | Energy | Limit |
|---|---:|---:|---:|---|
| Basic Attack | 3 | 0 | +2 | Always available while alive |
| Skill | 2 | 4 | +2 | Cannot use on consecutive rounds |
| Ultimate | 7 | 0 | −4 | Requires full energy |
| Reversal | 2 returned | — | 0 | First fully guarded attack only |

Vesper chooses Basic Attack, Basic Attack, Ultimate. Try these fixtures against that plan.

| Player plan | HP after round one | HP after round two | Final HP | Result |
|---|---|---|---|---|
| Skill, Basic Attack, Ultimate | 12–8 | 9–5 | 2–0 | Victory |
| Basic Attack, Basic Attack, Ultimate | 9–9 | 6–6 | 0–0 | Draw |
| Basic Attack three times | 9–9 | 6–6 | 0–3 | Defeat |
| Basic Attack, Basic Attack, Skill | 9–9 | 6–6 | 3–4 | Defeat |

## Tests

From `mobile` use the commands below. The web tests use isolated headless browser profiles and local assets. Install Chrome or set BROWSER to a supported Playwright Chromium channel such as msedge.

```powershell
npm run typecheck
npm run lint
npm test
npm run build:web
npm run test:web
```

## Release plan

| Stage | Scope |
|---|---|
| M0 | Local exhibition, training, fighter studio, saves, accessible controls and bundled offline validation. See verification for remaining gates. |
| M1 | Local defense and return codes, replay inbox and cosmetics are playable. Expand the catalog, balance the game, tune low-end device performance and test on physical phones. |
| M2 | Loopback account and friend prototype. Still planned are hosted sign-in, immutable server defense revisions, trusted match settlement, receipts, inbox and abuse controls. |
| Later | Invitations with web guest duels, accessibility and localization passes, additional content pipelines, release signing and store readiness. |

These stages reflect the available brief. Online endpoints, public releases and cloud resources have not been provisioned. All current matches are local.
