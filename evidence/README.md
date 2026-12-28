# Local verification

Run commands from `mobile/`. The complete setup and duel fixtures are in the [README](../README.md). The original GitHub checkout was commit `0a83b01`. Project files outside the clone were preserved.

## Automated checks

- `npm run typecheck` passed with strict TypeScript.
- `npx expo lint --no-cache` passed. The uncached run cleared a stale unused-import warning from a concurrent test edit.
- `npm test` passed 10 tests in two Jest suites. The tests cover legal plans, mirrored results, simultaneous KO, cooldown, guard, passive reuse, 24 unique trivia prompts, 300 generated sets, deadline expiry, interrupted saves, replay consistency, duplicate reward inputs, one-time gold purchase and malformed defense codes.
- `npx expo export -p web --max-workers 2` and `node scripts/ui.cjs` passed in local headless Chrome. The test fulfills browser requests from the export and uses a disposable profile. It verifies both opening orders, all sets, an incorrect answer, partial set reload, all four playback paths producing equal round logs, cosmetics and preview, replay, a copied defense, and draw and loss on the lightweight renderer. The browser screenshots are 390 × 844. The lightweight test also uses 360 × 640.
- [Battle](battle-web.png) · [Victory](victory-web.png) · [Training](train-web.png) · [Create](create-web.png) · [Ultimate](ultimate-web.png)

## Android

Tested with Android SDK emulator 37.1.11.0 on Windows, AVD Passakay_API_36, model sdk_gphone64_x86_64, Android API 36, 1080 × 2400 at 420 dpi, SwiftShader. The temporary session used `-read-only -no-snapshot -no-window -no-audio`. The game used the embedded JavaScript bundle. Airplane mode was on and Wi-Fi off. No Metro connection was required.

The Gradle command in the README produced the two-ABI APK. Android SDK apksigner verified the v2 development signature. Archive inspection found libreactnative.so in arm64-v8a and x86_64, four WAV files and the Android bundle. Only x86_64 was exercised. The APK is an ignored local build output at `builds/FlexWars-0.1.0.apk` in this checkout. SHA-256 is `22482C02561E763A9F3602085651424E29AEED5728A44CE09444C09CF7A44411`.

On the first working x86_64 build, Skill → Basic Attack → Ultimate ended 2–0, with a crown. Quick answers Roots, 21 and 29 paid 30 XP and 15 gold. The guest bought Solar shades and equipped the crown. The subsequent dual-ABI build retained the result and showed the entire three-round recap. The earlier launch crash in the monolithic Three.js build was resolved by changing Metro module resolution.

The rapid text entry check saved Kiwi and Monsoon, force-stopped the application and matched both names on relaunch. Rematch used the saved coat, crown, shades and fighter name. The final APK retained that guest through installation. Light mode persisted through a second force-stop and cold launch in airplane mode. The 2× rematch produced the same 2–0 result and no second crown. Both themes also survived reload in the web tests.

For the reverse order, the disposable emulator started with a clean guest on the final APK. The Android UI inspector timed out during the first timed question, so the successful repeat used direct taps. The [perfect Quick set](perfect-android.png) paid 30 XP and 15 gold. [The following exhibition](training-first-android.png) finished 2–0 with the first crown and all 15 gold still present.

| Android capture | What to inspect |
|---|---|
| [Dark](rematch-android.png) and [Light](light-battle-android.png) | Same custom fighter, different appearance setting |
| [Settings](settings-android.png) | Appearance and playback controls |
| [Train](light-train-android.png) and [Quick feedback](perfect-android.png) | Set choices and a perfect receipt |
| [Create](light-create-android.png) and [Ultimate](ultimate-android.png) | Saved cosmetics and custom signature |
| [First exhibition](victory-android.png) and [rematch](second-android.png) | First crown, recap and subsequent victory |

## Platform limits

No physical Android phone, iPhone, iOS simulator or App Store build was tested. Emulator frame rate does not establish performance on phones. Audio files are bundled and playback is wired, but speaker output, interruption behavior and mixing need listening tests. Two-device delivery, remote result synchronization, a web guest invitation route and store distribution are outside the locally verified flow.
