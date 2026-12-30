# FlexWars implementation prompt — Challenge my Pip

You are the lead developer, game designer, 3D artist and technical director for [JoshMango/FlexWars](https://github.com/JoshMango/FlexWars.git). Work directly in this repository. Implement and verify the game described below. Continue beyond planning, designs and isolated screens.

## The experience to ship

Make a player proud enough of their Pip to share one challenge link. A friend opens it, sees the actual decorated Pip, plays a turn-based 1v1 while the owner is offline, trains, improves, fights the same opponent again, designs their own Pip and sends their own challenge. Make that entire journey possible in a mobile browser without installing the app.

Deliver the same progression, rules and navigation on Android, iOS, mobile web and desktop web. Keep Android first. Use the existing Expo, React Native and strict TypeScript project in `mobile/`. Preserve shared game logic, offline practice, real-time 3D, the theme system and the local web build. Avoid a separate website implementation.

## Begin in the existing codebase

1. Read README.md, AGENTS.md and SKILLS.md completely. Inspect Git status, branch, remotes, current changes, test evidence and tools. Preserve other work. Run the existing tests and capture current web and phone behavior before editing.
2. Trace `mobile/App.tsx`, Welcome, Battle, Social, Studio, Catalog, the arena and wardrobe, profile and storage, lesson and duel engines, defense and result codes, and the scripts for local accounts and offline web builds. Reuse them where appropriate. Check the actual checkout before assuming file locations.
3. This brief supersedes older product requirements for repeated guest onboarding, alternate player bodies, the Catalog tab, gold as a currency and equal-strength friend duels. Preserve the original equal-stat exhibition and old replay rules. Update the three project documents and the affected tests as you implement the new behavior.
4. Build the invitation journey end to end first using two isolated players on a local test server. Then complete progression, navigation, social features and art across platforms. Make independent reversible decisions. Commit each working increment, check the remote and push every completed commit to the requested repository. Never force-push. Keep secrets, credentials, private data and build outputs out of Git.

## 1. Route by how the player arrived

Resolve incoming links before rendering onboarding. Keep first-visit history, invitation progress, authentication and tutorial reward receipts separate. A saved registration preference cannot authenticate anyone.

| Entry | Required behavior |
| --- | --- |
| First direct launch with no prior journey | Show the lively 3D FlexWars opening and skippable beginner tutorial once. Preserve the logo bounce, original sound effects, floating Pip, camera movement, short practice, training, rematch and customization. |
| Returning direct launch, including guests | Open the main Battle screen. Resume a saved match or offer to continue interrupted work. Do not force the tutorial again. Keep manual replay in the menu with no repeat reward. |
| Valid challenge link, new or returning player | Bypass the ordinary opening, tutorial and home screen. Restore the invite, handle identity if needed and open the inviter's duel. Never show Vesper in place of a missing inviter. |
| Returning from login, refresh, app restart or app link | Resume the correct challenge and step exactly once. Do not lose the opponent, count an extra turn or issue a second payout. |
| Expired, revoked, malformed, self-issued or inaccessible invite | Explain the specific outcome without leaking private data. Offer a safe exit and a clear recovery action. Never silently substitute a bot or interrupt a different active duel. |

Treat finishing or skipping the direct tutorial as handled. A player who has already started the invitation journey should not be forced into the separate beginner tour on the next ordinary launch. Let them replay it voluntarily. Migrate existing active profiles as returning players. Preserve an unfinished rematch checkpoint. A manual tutorial link can still explicitly request replay.

Handle cold and warm native links, web links in Facebook and Instagram browsers, ordinary desktop browsers and the installed web app. Keep the intended challenge through authentication redirects. Resolve offline links from a previously cached valid snapshot only as clearly labeled practice. Otherwise keep the link and offer retry.

## 2. Sharing and sign-in

Keep an obvious **Share challenge** button fixed at the top of Battle within safe areas. It must remain reachable on small screens without covering health, actions, playback controls or the menu. Show whose Pip the player will share and preview their current outfit, level, stats and defense.

- Generate one canonical HTTPS URL such as `https://<configured-host>/c/<opaque-id>`. Copy link copies only that URL. Add native sharing, supported browser sharing, a Facebook share action and an Instagram-friendly share card with a copy-link fallback. Let the player choose the recipient and confirm any post. Never send automatically or announce a successful post just because a share sheet opened.
- Give the link a useful preview with the rendered Pip, player-selected display name, level and a challenge line such as “Can you beat Mira’s Pip?” Serve preview metadata before JavaScript runs. Link previews and crawlers must never create an account, start a duel or consume an invite.
- A shared link points to an immutable, versioned defense. Capture the exact appearance, equipment, stats, perks, legal three-turn plan, rules version and visual recipe. Reuse the link until the owner changes or revokes that snapshot. Existing duels keep their original opponent. Give players a way to revoke links and control visibility.
- Use verified Android App Links and iOS Universal Links when a domain and app identifiers are configured. Provide a working web fallback on the same URL. Keep a local two-profile demonstration available. Label test URLs honestly. A localhost URL cannot reach a friend on a different phone.
- A returning player with a valid session should enter immediately. For a new visitor, show the inviter's fighter behind a compact identity prompt. Offer **Continue with Facebook** where configured and **Play as guest**. Keep the guest path visible if login is canceled, declined, unavailable or blocked by an embedded browser.
- Create or link a social account only after the player authorizes the provider and the server verifies the result. Request minimum profile data. Never infer identity from the referrer, app browser, URL parameters or installed apps. Do not silently import contacts, create an account from a link preview or collect social passwords.
- Confirm current platform support before implementing Instagram login. Meta's documented Instagram API targets professional accounts. For ordinary Instagram users, support opening the duel from Instagram and sharing back to it without requiring an Instagram login. Only show a provider sign-in button when the app has an eligible, working integration.
- Include **Sign in as guest** with only a username and password for a recoverable FlexWars profile. Explain when this creates a local game account and distinguish it from an existing-account login. Also permit immediate temporary guest play without credentials when the account service is unavailable. Preserve the challenge when a guest upgrades. Prevent duplicate identities and silent account merges.
- Keep provider secrets and verification on the server. Never put tokens, private profile details, passwords, score claims or raw save data in a shared URL. Use appropriate secure session storage, protected callbacks and throttled authentication. Keep credentials off plain HTTP LAN previews.

Review [Meta's Facebook Login flow](https://developers.facebook.com/docs/graph-api/get-started) and [Meta's Instagram API documentation](https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api) before wiring provider-specific features. Verify current Expo, Android, Apple and browser guidance for links and sharing. Prefer official documentation.

## 3. Play the invitation journey

Implement explicit, resumable steps with a single owner for transitions. Persist the challenge ID, defense revision, rules version, match ID, step, training set and receipt, upgrade and rematch IDs. Keep the first and second results available for comparison.

1. **First duel.** Show “You vs Mira’s Pip” and “Saved defense” with the real inviter's loadout. Explain the three controls briefly in the arena. Use the complete simultaneous turn-based system with Basic Attack, Skill, Ultimate and passive Reversal. Keep trivia outside combat. Preserve camera orbit, front-facing action shots, impact effects, skip, 2× and reduced motion.
2. **Result.** Show the real win, loss or draw and a short explanation based on actual turns. Offer **Train for a rematch** after every outcome. Never manufacture a loss or guarantee the next win.
3. **Three trivia questions.** Give three short, reviewed, assisted questions with hints, corrective feedback and retry. Show earned Points after each correct answer. A question can pay once. Save the final training receipt atomically. No paid AI dependency.
4. **Level up.** Show the old and proposed overall stats, exact Points cost, remaining balance and a clear confirmation. Make the first complete set sufficient for the starter upgrade. Demonstrate the improvement visibly. Handle existing high-level or capped players honestly. A decline leaves Points intact and still allows a rematch.
5. **Rematch.** Fight the exact same defense with its original level, gear and action plan. Use the challenger’s updated build. Compare actual health, damage dealt or blocked and the two results. Explain why stronger stats can help while strategy still matters.
6. **Design Pip.** After the rematch recap, open the 3D designer with rotating Pip above a browsable Shop catalog. Let the player try on full sets, combine or remove individual pieces, and save. Provide an obvious **Done** action and a way to leave the flow early.
7. **Home and sharing.** Return to Battle with the newly dressed fighter visible. Offer “Train again” and “Challenge a friend.” Preview and share this player's own updated defense. Offer to add the original challenger through an explicit friend request. Never auto-add them.

Opening the same link again must not duplicate upgrades or rewards. Allow another ordinary duel after completion. A new invite must not erase an existing unfinished match. Provide a choice to resume or intentionally leave it.

## 4. Points, leveling and builds

**Points are the sole spendable currency. Only training can mint them.** Preserve trivia, math, logic, memory, relaxed puzzles and existing practice modes. Keep training freely accessible outside invitations. Battles, referrals, logins, posts, purchases, replays and previews award zero Points. Keep the existing one-time exhibition crown as a cosmetic achievement.

- Track lifetime training Points earned, Points spent and available balance. Display the spendable balance in Shop and Level Up. Rank friends by clearly labeled lifetime training Points so spending never lowers rank. Treat this ranking choice and the following numbers as tunable starting defaults.
- Start with 10 Points per unique correct answer and 30 for a perfect three-question set. Award on a settled training receipt. Show pending earnings during the set. Distinct legitimate sets can earn again. A replay, retry, second tab or repeated request cannot settle the same receipt twice.
- Make **Level Up** a dedicated, directly selectable tab in the fighter area alongside **Design** and **Build**. One confirmed purchase raises the overall level and a predictable package of general stats. No manual attribute allocation. **Build** equips owned functional perks. Cosmetics remain separate. Show before and after numbers, balance and the next training goal.
- Start with a first level cost of 30 Points. As a test fixture, a level 1 Pip has 12 HP and a 3-damage Basic. At level 2 it has 13 HP and a 4-damage Basic. Show the new numbers in the rematch. Use a centrally configured, bounded curve for later levels and caps. Playtest the impact of each change on a three-round match. Avoid unbounded damage, guaranteed victories or stacking that removes meaningful move choices.
- Introduce a versioned progression ruleset for challenges and an appropriate bot practice mode. Preserve legacy `duel.v1` simulations, first exhibition fixtures, old defenses and replay decoding. Freeze both builds at match start. Validate ownership, slot limits, level and perks before resolving moves. Record any perk triggers in the battle log and recap.
- Migrate old saves once with a versioned, tested migration. Preserve purchased cosmetics, equipped IDs, crown, fighter name, ability styles, records, receipts, settings and defense history. Map remaining training-earned gold and historic training receipts to Points using a documented conversion. Reconcile historical spending. Never add XP and gold together for the same training. Preserve unmatched legacy history without minting unverified online Points.

## 5. Navigation and screens

Keep five visible primary destinations on phones — **Train · Battle · Shop · Leaderboard · Social**. Make the leaderboard one tap away. Place a persistent, labeled **My Pip** entry on the home fighter portrait and in Shop. It opens **Design · Level Up · Build**. Keep existing Create links working through that destination. Use a clear desktop layout with the same labels, actions and selected states.

### Battle and home

- Make **Bot**, **Friends** and **Public** visible battle subtabs. Default to **Bot** and display “1v1 vs bot · Vesper” or the real bot name. Keep the arena full-screen with floating controls, a fixed Share challenge action and a menu for records, replays, preferences and help.
- **Friends** shows only accepted friends with available saved defenses. Include level, outfit preview, relevant stats and a direct challenge action. Explain unavailable or private defenses. **Public** is a paginated directory of registered players who enabled public challenges. Never expose private profiles by default. Do not mix it into the friends leaderboard.
- Use the same versioned defense and match resolver for links, accepted friends and public opponents. Distinguish a saved offline defense from a live player. Switching tabs cannot reset active matches or overwrite recorded outcomes.

### Shop and the single Pip body

- Rename the primary **Catalog** destination to **Shop**. Preserve legacy `?view=catalog` links as aliases. Show **Catalog** first and **Items** second. Keep the current animated fighter visible while browsing. Clearly distinguish owned, equipped, previewing and purchasable items.
- **Catalog** sells cosmetic sets and individual wearable pieces. Retain all eight original collections and 48 pieces. Provide head, face, torso, arms, legs and shoulders. Let players equip a whole bundle, remove individual parts, mix collections, preview paid pieces without committing, and restore the prior look. Show exact prices before confirmation. A cosmetic change never changes combat stats.
- **Items** sells gameplay perks exclusively with training Points. Start with at least three distinct, tested perks, such as a small starting HP bonus, a once-per-duel guard bonus and a conditional low-health shield. Make triggers, costs, caps, conflicts and durations explicit. Start with a single equipped perk slot. Only grant a perk once per successful purchase. Never charge a second time to re-equip it.
- Use **Pip as the only selectable player body**. Remove body selection and alternate-body paths from all new designs, previews, player snapshots and shop thumbnails. Refit existing pieces to Pip’s actual head and joint anchors. Preserve named NPC rivals such as Vesper. Keep a compatibility path for old historical replays without exposing alternate selectable bodies.
- Prepare a reusable Pip bundle format with IDs, palette, per-slot geometry, anchor offsets, conflicts, thumbnail, ownership and preview rules. Verify clipping while spinning, attacking, guarding, taking hits and using an Ultimate. Document how to add a collection without editing combat code.
- Continue with original art now. When the owner supplies the promised character reference files, review the actual supplied material and adapt supported details to the single Pip rig. Keep a source record for each bundle. Do not retrieve or recreate recognizable franchise characters from names alone. Keep existing work moving while the folder is pending.

### Leaderboard and Social

- **Leaderboard** is a prominent primary tab. Show accepted friends only, plus a separate personal comparison row. Never list strangers, pending requests or blocked players. Show rank, name, lifetime training Points, level, Pip preview, general stats, equipped functional items and cosmetic set or “Mixed outfit.” Open a full, rotatable 3D profile on selection. Keep ties consistent and display an inviting empty state with an Add friend action.
- **Social** opens directly to the friends list. Put a local friend filter at the top. A friend’s profile is read-only and shows their outfit, build, stats and Points. Move public matchmaking to Battle and account management to profile/settings. Keep **Add friend** and **Requests** easy to reach.
- **Add friend** searches by exact username or UID. Distinguish “Player not found” from connection errors. Handle self-search, duplicate requests, incoming requests, already-friends, blocked users, acceptance, decline, cancellation, removal and blocking. Update permissions, lists and rankings promptly. Opening a challenge never implies friendship.

## 6. Implementation and visual standards

Preserve the playful, light-first visual identity, optional dark mode, original sounds, tactile button presses and lively 3D motion. Give Pip personality with eye contact, idle movement and expressive reactions. Keep battles cinematic and readable, with front-facing shots of the acting fighter, a distinct Ultimate, impact frames and well-timed movement. Keep skip, mute, reduced motion, 2× playback and lightweight graphics. Respect browser audio gesture requirements. Avoid repeated audio cleanup after native player release.

Use smooth camera travel between key moments. Let the post-training camera reveal the stronger fighter and the changed numbers together. Make the invitation itself look like a challenge from a person, with the sender’s outfit as the focal point. Avoid generic dashboards, decorative metrics, dense card grids, fake activity or placeholder players. Use large touch targets, accessible names and real keyboard focus. Test small phones, short landscape windows, desktop and mobile keyboards. Use inexpensive previews in long lists and reserve a live 3D canvas for the active fighter or duel.

Keep game rules pure and separate from rendering. Use local adapters until a hosted environment is explicitly approved. Extend the existing local server where practical. Model player identity, relationships, inventory, equipment, training receipts, spending, defense revisions, invites and matches with clear access rules. For connected play, validate training, ownership, legal actions, balances, snapshot visibility and results on a trusted server. Make purchases and settlement atomic and safe to retry. Never trust a client-supplied winning result, Point total or claimed loadout. Separate offline practice records from verified rankings. Do not silently upload a guest save.

Build locally with free tools. Do not spend money, subscribe, provision cloud services, publish externally, send invitations or post to real social accounts without explicit authorization. The requested GitHub pushes are authorized. Where provider credentials, app review, domain verification or hosting are unavailable, finish a testable local path and document the precise external dependency. Never display a pretend login, a dead share button or an unverified “sent” confirmation.

## 7. Order of delivery

1. Add failing tests for entry routing, save migration, training-only currency and immutable challenge snapshots. Implement the pure rules and local storage changes.
2. Prove the core journey with two isolated local profiles. Player A dresses Pip and creates a link. Close A. Player B opens the link, plays both duels around a real training set and upgrade, changes their outfit and generates a new challenge. Verify B can leave and resume at every boundary.
3. Complete the single Pip wardrobe, Shop, Items, My Pip and Level Up. Build the Battle subtabs, friend management and friends leaderboard. Integrate the sharing surfaces and the authorized sign-in methods.
4. Verify web and native behavior, fix failures, inspect visual evidence and tighten performance. Keep each milestone runnable. Continue through every independent step even if live provider setup is blocked.

## 8. Acceptance tests

Run typecheck, lint, Jest, the Expo web export and the complete browser suite from `mobile/`. Update assertions for the new specification while preserving older functionality. Extend the Android emulator checks. Add automated coverage for each case below.

- A fresh direct guest sees the animated opening once. Skip, completion, reload, force-stop and subsequent direct launches behave as specified. Manual replay does not pay again. Existing guests and account holders keep their saves.
- An invitation wins over ordinary onboarding on every platform. Test new and returning players, fresh and warm starts, canceled login, offline recovery, invalid links, duplicates, two tabs, app restarts, crawlers and a conflicting active duel.
- In two independent sessions, A changes outfits after sharing and then goes offline. B still sees the original snapshot twice. Three assisted answers yield 30 Points exactly once. A level purchase deducts 30 once and changes the measured attack and HP. Results can be wins, losses or draws. The final shared link features B’s new Pip.
- Battles, sharing, shopping, previews and duplicate submissions mint no Points. Test insufficient funds, maximum level, repeated purchases, conflicting perks, interrupted writes, concurrent spending and rejected client tampering.
- Every player bundle fits Pip in the studio, both camera directions and combat. Body selection is absent. Old saved cosmetics and replays remain readable. New settings, outfit, equipped perk, Points and match state survive restart.
- A third unrelated account cannot read private friend details or appear in the leaderboard. Accepting, removing or blocking a friend changes visibility as expected. Only opted-in profiles appear in Public. Spending Points does not reduce lifetime rank.
- Test Chrome desktop, phone-sized web, offline reopening, the portable build, browser audio, Android release installation in airplane mode and a force-stop during a combat animation. Test an actual iOS build when available. Report exports separately from device runs. Include screenshots of both entry paths, upgraded stats, rematch, Shop, leaderboard, Social and sharing.

Finish with launch instructions, changed files, pushed commit hashes, test commands and outcomes, screenshots, design decisions, remaining defects, provider or hosting prerequisites and a short two-player demo. Be exact about what works locally, what works between devices and what has actually been verified. Begin implementation now.
