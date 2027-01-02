# FlexWars development

Build the Android game in `mobile/` with Expo, React Native and strict TypeScript. Keep iOS portable. The original workspace briefs contain fragments of two designs. The current brief, [rules](README.md#combat) and [playbook](SKILLS.md) keep Train, Design and Battle independent across native and browser navigation.

1. Keep combat deterministic and simultaneous. No training questions, deadlines, balances or renderer state in battle rules. Test the worked examples before changing the UI.
2. Give a new guest a fully playable fighter and exhibition. Keep Basic Attack, Skill, Ultimate and automatic Reversal readable on a small phone. Preserve the local mode label.
3. Keep all three training modes playable offline. Supply explanations and plausible alternatives. Only Quick uses a deadline. Review each new authored question for clarity, correctness and a single valid answer.
4. Reuse the articulated rigs, camera timeline and bundled effects. Check both heights and both camera sides. Keep silent, skip, speed, reduced motion and lightweight graphics available. Never put a scene graph or an executable script in a save.
5. Settle the last action and reward in one write before playback. Keep immutable match builds, defense plans, a one-time crown and separate training receipts. Preview, replay and imported defenses cannot grant rewards.
6. Treat pasted codes as untrusted. Never infer ownership or remote wins from a local snapshot. Future verified play needs a trusted service and separate storage. Ask before provisioning, publishing, sending invitations or spending money.
7. Run the commands in README and report platforms separately. Recheck a clean installed build in airplane mode, force-stop and relaunch. Exercise battle first and training first. Preserve evidence and disclose missing physical-device and iOS passes.
8. Use the shared theme palette for menus, controls, labels and navigation. Start new guests in light mode, honor saved choices and check both appearances. Preserve the player's fighter and effect colors. Keep the full-screen arena under the controls and check that both the menu and all three moves remain reachable without scrolling.
9. Push each completed commit to the requested GitHub repository. Check the remote branch before pushing, avoid force pushes, and keep build outputs and local credentials out of Git.
10. Keep Android and web on one game implementation. Run `npm run build:web` then `npm run test:web` for browser changes. Verify the phone layout, wide layout, offline reopen and portable file. Check upgrades with older tabs still open and ensure tutorial replay preserves progress. Keep LAN access opt-in and public deployment separate.

11. Preserve original Pip designs and collection IDs. Only historical replays and old codes may use retired forms. Show the ordinary tutorial once, with voluntary replay. Resolve challenges first and persist each checkpoint. Keep Points exclusive to settled training. Preserve duel.v1 and freeze pip.v2 builds at kickoff.
12. Keep local test accounts on loopback. Hosted accounts require the configured HTTPS domain and durable private storage. No credential entry on plain HTTP LAN previews. Verify that only accepted friends can access friends-only snapshots. Test opt-in public visibility, invitation access, blocking and withdrawal separately. External sign-in, contact imports and publication require separate integration and authorization.

13. Run the multi-tab challenge test and the Pip purchases test against a fresh web export. Test link previews without sending messages. Do not mix cached practice with verified results.

14. Keep WebFrame and browser history behavior scoped to the browser. Check both sidebar transitions, reduced motion, fixed subtabs, search and outfit changes after a turn. Exercise defense access with unrelated accounts and guest links. Keep server-delivered logs separate from verified progression.

15. **Always read and update [handoff.md](handoff.md).** At the start of every work session, fetch the latest `origin/main`, read its handoff and reconcile it with the current branch before choosing work. Check the [FlexWars Linear board](https://linear.app/flexwars/team/FLE/all) when available. Claim the task in the ledger before editing shared files. Update it at every status change, before handing work to another agent and before ending a session, including blocked or unfinished work.

    Use the board's status values, author (`mango` for the owner or `bern` for the contributor), branch, issue ID when available and timestamp in UTC+08:00. Record what changed, test evidence, blockers and the next action. Refresh the header timestamp. Re-read the latest board before committing, preserve other contributors' edits and coordinate sequential updates. A read-only agent must send its handoff to the coordinating writer. Keep feature changes on their own branch until verified and merged.

16. Use [database operations](docs/DATABASE.md) for the web database. Keep the Supabase connection string server-only. Test the real PostgreSQL handler inside a rolled-back transaction, plus sign-in across isolated browser contexts. Preserve separate guest saves.

17. Before every web deployment, including pushes that trigger Vercel, run `npm run check:web` in `mobile/` with Chrome available. Fix failures and verify the affected flows at phone and desktop browser widths in both themes. Record the evidence in `handoff.md`. After deployment confirm the production commit and smoke test the public site.

18. Keep optional browser Trivia Clash separate from `duel.v1`. Neither replays nor Clash award Points. Keep private study notes and deck codes out of the cloud save and network calls. Check the three-answer receipt, repeat-card guard and daily cap when changing study rewards.

The root workspace briefs remain available outside this clone. Keep these repository instructions, the README and SKILLS in sync with the application.
