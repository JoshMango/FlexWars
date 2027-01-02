# FlexWars

**Intelligence is the ultimate flex.** Train in short puzzle sets, personalize a raincoat-wearing pear called Pip, then take on Vesper in three rounds. The original concept linked correct answers to combat moves. The current game separates training, creation and battle. You can fight immediately.

The playable local prototype lives in [mobile](mobile). See [technology stack](docs/STACK.md), [engineering notes](SKILLS.md), [development instructions](AGENTS.md) and [verification](evidence/README.md). No registration, API keys, paid models or hosted services are needed to play.


## Challenge my Pip

A first direct visit opens a skippable 3D tutorial. Return visits resume the game. Replay the opening from the browser sidebar or the native Battle menu for practice. A challenge link bypasses the tutorial. Browser guests play locally. Signed-in web players sync their save to their account. Training streaks earn a once-daily bonus of 10 Points from day two and 20 Points from day seven.

### Two-player demo

1. Start the browser build below. Use two separate browser profiles on the same origin. For two phones use the same LAN address. Keep the server running.
2. As the sender, choose **Shop → Berry Bounce → Done**. Set a three-move plan in Fight record or keep Skill, Basic Attack, Ultimate. Choose **Share challenge → Create challenge link** and copy the link. Change your outfit or close the sender’s browser.
3. Open that URL in the other profile. Choose **Play as guest**. You face the original saved defense. Try matching its three moves, then choose **Train for a rematch**. Each correct answer is worth 10 Points, credited together when the set is finished.
4. Spend 30 Points to go from 12 HP and 3 Basic damage to 13 HP and 4 Basic damage. Alternatively keep the Points. Play the same opponent again, compare your results and choose **Design my Pip**. Dress Pip, tap **Done** and create your own link.

**My Pip** opens Design, Level Up and Build. Set a name, colors and signature, or equip one perk. **Shop** offers eight original Pip outfits and six interchangeable slots. Four sets are free. Try on paid pieces before buying. **Items** lists the cost and effect of each perk. **Bot** switches between the equal-stat exhibition and practice with your level and perk.

**Social** supports registration on the HTTPS site and on the PC preview. Use a unique username of at least 3 characters and a password of at least 8 characters. No character mix is required. Accounts are specific to each server. Search by exact username or UID, send a request, refresh and accept on the other side. In Account, share your current snapshot with friends and update it after training or changing outfits. Public challenges require separate opt-in. Use Refresh to see changes. Sign-in survives reload and lasts up to seven days. New accounts start from this browser’s game. Returning accounts restore their saved game. Sign out to return to the separate guest save. The friends leaderboard compares lifetime training Points, so spending does not reduce rank. Snapshots and results are unverified practice.

Links use opaque IDs and last 30 days unless revoked. Anyone with a working link can view that defense. Localhost links work on the host computer only. Social provider login, contact imports and verified online standings are unavailable. Standalone HTML and the default native build can exchange equal-stat FW1 codes offline.

### Share previews

Web players can save a portrait card for Instagram when 3D rendering is available. Create the link with your fighter visible. The server returns the image with link preview metadata. Copy the URL separately. Previously opened anonymous challenges can reopen as labeled offline practice in a browser with the service worker active. A cached copy cannot check revocation until it reconnects.

[Opening](evidence/pip-opening-android.png) · [Battle](evidence/pip-arena-android.png) · [Challenge](evidence/pip-invite.png) · [Upgrade](evidence/pip-upgrade.png) · [Rematch](evidence/pip-rematch.png) · [Shop](evidence/pip-shop.png) · [Friends](evidence/pip-friends.png) · [Leaderboard](evidence/pip-board.png) · [Card](evidence/pip-card.png)

## Play in a browser

The browser and Android editions share the Expo game, 3D fighters, combat resolver, training sets, equipment, replay inbox, light and dark appearances, and sound effects. Battle fills the available play area. Health, energy and the opponent’s intent sit above the fighters. Tap a circular move below them to act. In a browser, use the top-left menu button to slide the sidebar out or back in. Reduced motion makes this instant. Back returns to the last page. The top-right Sign in/register button becomes your Pip portrait while signed in. Desktop and phone browsers keep section tabs centered above the content. Android and iOS retain their native navigation.

### Browser controls

- **Train → Training** rotates 48 offline questions across Nature, Space, Words, Shapes, Science, Geography, Technology and Music. Quick also includes addition, subtraction, multiplication, exact division and number patterns. Chill and Memory stay untimed.
- **Train → Study decks** stores up to 12 decks of 40 cards per browser profile. Enter cards manually, paste `Term: Definition` lines, use paired `Q:` and `A:` lines or write a sentence with one `{{hidden answer}}`. Preview and save. Import an SD1 code the same way. A code contains the actual notes. Only share it with people who should see them.
- **Flip cards** is free practice. **Start quiz** needs at least four different prompts and four distinct answers. Use at least three letters or digits per prompt and two per answer. Each three-question quiz pays 10 Points per newly correct prompt, once per local day, up to 60 study Points daily across decks. The third answer saves the receipt and balance together. Decks stay on the device even when signed in. Export a code before clearing browser data.
- **Battle → Clash** opens a separate local trivia practice match against Vesper. The first correct answer within 10 seconds deals one hit. A miss locks that fighter out. Equal times and two misses deal no damage. Each fighter starts with 3 HP. A knockout ends the match, otherwise the highest HP after five rounds wins. Equal HP is a draw. Clash never pays Points or changes the regular battle record.
- **My Pip** shows the equipped fighter and the Points needed for the next level. Level Up shows the expected stat changes. Light mode is the default. Choose charcoal dark mode in Settings.
- **Battle → Bot** uses your latest saved appearance, even if you customize between turns. The active duel keeps its starting level, perk, HP and move history. Replays show the recorded appearance.
- **Shop → Catalog** filters collections by name or piece. Choose a slot to narrow the matches. **Shop → Items** searches perk names and effects. The search box stays above the scrolling results.
- **Log → Defense Log** shows reported challenges against your shared Pip and imported FR1 results. The badge counts unopened defenses for this browser profile. Open a row to mark it read and play from your side. Reduced motion opens the recap. Use Refresh to check again. **Attack Log** lists your own completed player challenges. Bot history remains in Fight record.
- Attack history is part of the player save. Signed-in defenses are retrieved with your account. For guest links, use the browser that created the link. Automatic reporting requires the same server and a valid, accessible defense. It shares the challenger’s fighter, level, perk and moves with the defender. Offline code battles need a returned FR1 code. Older defenses that were never reported cannot be recovered.

[Browser arena](evidence/web-arena.png) · [Shop search](evidence/web-catalog.png) · [Items](evidence/web-items.png) · [Defense Log](evidence/web-defense.png) · [Attack Log](evidence/web-attack.png)

From a fresh checkout, use Node 22.17 or later in the 22.x line and run the following commands. No Android SDK is needed for the web build.

```powershell
cd mobile
npm ci
npm run build:web
npm run serve:web
```

Open [FlexWars locally](http://127.0.0.1:4187/) on this computer. Open ☰ → Settings and wait for **Ready for offline play**. Use **Install FlexWars** if your browser offers it. The browser stores your progress locally. Refresh the page after a build. If the old three-tab game keeps appearing, open [the current catalog](http://127.0.0.1:4187/play.html?view=catalog) on the same origin to bypass the previous offline cache. This keeps your guest. For returning players, direct links open [the tutorial](http://127.0.0.1:4187/play.html?view=tutorial), [Battle](http://127.0.0.1:4187/play.html?view=battle), and [Social](http://127.0.0.1:4187/play.html?view=social). In web Settings, use **Test sound** to check audio with Silent mode off.

- **Standalone file** — Open `builds/FlexWars.html` in a desktop browser. This copy embeds the game, fonts and effects. It works without the server. A browser may restrict saving from local files. Keep the file at the same path when updating.
- **Phone on the same Wi-Fi** — In the project root double-click `Play on phone.cmd` on Windows, or run `npm run serve:web -- --lan` in `mobile`. Open the printed network URL on your phone. LAN mode uses port 4188 so the PC preview can stay open on 4187. Only use a trusted network. Anyone able to reach that port can play the exported game. Keep the server running for this mode and stop it with Ctrl+C. A plain HTTP network address is for testing. Use a secure origin for installable offline play.
- **Restart on Windows** — Double-click `Play on PC.cmd` after building. The program prints the local address. Use the same browser, address and port to return to the same guest. Browser profiles, the portable file, LAN addresses and the installed Android app have independent saves.

The exported site lives in `mobile/dist` and expects a dedicated web origin at its root. The PC server exposes the web output and the local Social test API. LAN mode includes a separate invitation store and disables accounts. Both outputs are generated locally and excluded from Git.

### Web hosting and Supabase

[Play FlexWars](https://flexwars.vercel.app/). The web frontend calls the same-origin Vercel function. Supabase PostgreSQL holds nine game tables in the `public` schema. Row-level security and restricted grants keep them accessible through the server API only. The game keeps its username and password sign-in. Guest progress remains browser-local. The first account save imports the current game when there is no server copy. On another browser sign in to restore progress, designs, purchases, streaks and replays. Check the Account page for sync status. An older save cannot overwrite a newer server revision. On a device conflict reload to retrieve the server copy. The unsent copy stays under `flexwars.recovery.<uid>` in that browser.

Run `npm ci` at the root for hosting dependencies and separately inside `mobile` for Expo. The root Vercel project uses `vercel.json` and a private `FLEXWARS_DATABASE_URL` for the Supabase transaction pooler on port 6543. Supply the dedicated flexwars_api login, project reference and password through server secrets. Never prefix this variable with EXPO_PUBLIC. See [database operations](docs/DATABASE.md) for migration and verification. Local Expo and the offline PC preview continue to work without cloud credentials.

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
- **Train** offers three tasks per set. Quick includes trivia, arithmetic and an explicit number rule, each with 20 seconds. Chill asks for the odd tile. Memory lets you study and hide a code. Each correct answer earns 10 Points on completion, up to 30 per set.
- **My Pip → Design** changes the name, coat, crown, shades, Ultimate name, effect and color. Solar shades cost 30 Points once. Preview is cosmetic. A match already in progress keeps its starting build. Tap Rematch after customizing.
- **Fight record** is in the browser sidebar. On native phones it is in the top-right Battle menu and under the clock icon in Train and My Pip. Open past results and replays, check achievements, choose three defense moves and save a snapshot. Share its FW1 code through the device share sheet. A friend can paste it in Fight record to challenge the saved defense offline.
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
| M2 | Browser account and friend prototype. Still planned are immutable server defense revisions, trusted match settlement, receipts, inbox and abuse controls. |
| Later | Hosted invitations, accessibility and localization passes, additional content pipelines, release signing and store readiness. |

These stages reflect the available brief. Online endpoints, public releases and cloud resources have not been provisioned. All current matches are local.
