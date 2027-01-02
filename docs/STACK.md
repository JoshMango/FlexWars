# FlexWars technology stack

FlexWars 0.1.0 shares combat, training, progression and 3D rendering between the Android, iOS and browser targets. Versions come from the [app lockfile](../mobile/package-lock.json) and [web server lockfile](../package-lock.json). The [Expo configuration](../mobile/app.json) registers four native plugins. A dependency in a lockfile does not establish a successful deployment or device test.

## Languages and application

| Technology | Version | What it does in FlexWars |
|---|---|---|
| TypeScript | 6.0.3 | Strict types for fighters, combat moves, questions, inventory, screens and saves. TSX combines the screen layouts with their interaction logic. |
| JavaScript | Node.js 22.17.1 locally | Runs the local HTTP service, build scripts, service worker, browser tests and the Vercel function. |
| SQL | PostgreSQL 17 and SQLite | Defines account, friend, invitation and replay tables. Parameterized queries read and update them. |
| HTML and CSS | Web platform | Provide the web page, responsive sizing, focus styling and sliding sidebar. |
| JSON | Data format | Describes app configuration, versioned game saves, defense snapshots and API messages. |
| expo | 56.0.24 | Coordinates Android, iOS and web development, native modules and web export. |
| react | 19.2.3 | Components, hooks and context hold screen state, navigation history, theme and player feedback. |
| react-native | 0.85.3 | Shared views, inputs, gestures, press targets and Animated transitions. |
| react-native-web | 0.21.4 | Turns shared React Native controls into browser elements. |
| react-dom | 19.2.3 | Mounts the React interface in the browser. |
| react-native-safe-area-context | 5.7.0 | Keeps the HUD and controls clear of device cutouts and system bars. |

## Graphics, sound and assets

| Library or tool | Version | What it does in FlexWars |
|---|---|---|
| three | 0.175.0 | Builds 3D shapes, materials, cameras, lights and fighter rigs. |
| @react-three/fiber | 9.8.2 | Connects React to Three.js canvases and frame updates using web and native adapters. |
| expo-gl | 56.0.6 | Provides the native graphics surface for the 3D renderer. Browser rendering uses WebGL. |
| react-native-svg | 15.15.4 | Draws item illustrations, ability symbols, portraits and arena backgrounds. |
| expo-linear-gradient | 56.0.4 | Adds layered color behind combat controls to preserve contrast. |
| @expo-google-fonts/barlow | 0.4.1 | Supplies the bundled typeface for general interface text. |
| @expo-google-fonts/barlow-condensed | 0.4.1 | Supplies condensed type for titles, fighter labels and compact combat controls. |
| expo-file-system | 56.0.11 | Installed for native file handling. The app saves player progress through the storage adapters below. |
| Procedural modeling and motion | In repo | [Rig](../mobile/src/arena/rig.ts), [wardrobe](../mobile/src/arena/wardrobe.ts) and [playback](../mobile/src/arena/playback.ts) build and animate fighters from recipes. No Blender installation is required to run the game. |
| Sound generation | In repo | [effects.cjs](../mobile/scripts/effects.cjs) generates original, short WAV effects before packaging. |

### Native Expo plugins

| Plugin | Version | What it configures |
|---|---|---|
| expo-font | 56.0.7 | Loads bundled fonts so typography works offline. |
| expo-sqlite | 56.0.6 | Provides SQLite on mobile. The game uses its key-value interface for local saves. |
| expo-audio | 56.0.13 | Plays onboarding, interaction, reward and combat effects. Recording, microphone permission and background playback are disabled in the app configuration. |
| expo-asset | 56.0.25 | Resolves bundled assets such as the onboarding sound. |

## Databases, networking and hosting

| Component | Data and purpose | Scope |
|---|---|---|
| [Native SQLite](../mobile/src/data/storage.ts) | Saves the serialized player profile under flexwars.v1, including the equipped fighter, progression and local match state. | Per installation |
| [Browser localStorage](../mobile/src/data/storage.web.ts) | Stores the same save per browser profile and site address. Blocked storage can leave progress in memory for that visit only. | Per browser |
| [Node HTTP server](../mobile/scripts/serve-web.cjs) | Serves the Expo export and routes account and challenge requests. Plain HTTP LAN mode disables account access. | Local preview |
| [node:sqlite for Social](../mobile/scripts/social.cjs) | friends.sqlite holds account records, friend requests, accepted connections, blocks and shared defense profiles. | Local server |
| [node:sqlite for challenges](../mobile/scripts/invitations.cjs) | invites.sqlite holds challenge snapshots, card images and submitted duel reports. LAN uses a separate database. | Local server |
| node:crypto | Uses scrypt for password hashing, random session tokens and hashes for link secrets. | Server |
| Service worker and Cache Storage | [Worker](../mobile/web/worker.js) caches versioned web assets for offline play. Cached guest defenses are unverified practice. | Browser |
| Vercel project and function | The [routing config](../vercel.json) sends social, invitation, card and challenge requests to [api/game.js](../api/game.js). | Hosted browser API |
| Supabase PostgreSQL 17 | Nine private tables for accounts, session digests, friendships, blocks, shared defenses, invites, cards, duel reports and signed-in saves. | Web database |
| pg 8.23.1 | Connects the Vercel API through the Supabase transaction pooler with certificate verification and parameterized SQL. | Server only |

Signed-in web progress syncs across browsers. Guest and native saves remain local. Training questions and battle outcomes use local rules. No paid AI service is required. Facebook and Instagram sharing does not provide automatic social sign-in.

## Development and verification

| Tool | Version or target | Description |
|---|---|---|
| Git and GitHub | JoshMango/FlexWars | Track revisions and share source through the main branch. |
| npm | Lockfiles in root and mobile | Installs exact dependency trees and runs the project commands. |
| Expo CLI and Metro | Metro 0.84.5 | Bundle app code and assets. The web packer also emits a portable HTML file and service worker. |
| Android Studio, Android SDK, JDK and Gradle | SDK 36, JDK 17 | Build the Android app and run it on an emulator or connected phone. |
| Xcode | macOS | Required for a local iOS simulator or native iOS build. |
| jest and jest-expo | 29.7.0 and 56.0.6 | Run combat, save, reward, avatar, challenge and replay tests using the Expo preset. |
| @playwright/test and Chrome | 1.66.1 | Exercise browser flows, multiple accounts, phone layouts, offline reopening and screenshots. |
| eslint and eslint-config-expo | 9.39.5 and 56.0.4 | Check source for mistakes and Expo conventions. |
| prettier | 3.10.3 | Formats code consistently. |
| @types/jest, @types/react, @types/three | 29.5.14, 19.2.18, 0.175.0 | Supply editor and compiler type information for tests, components and graphics. |
| Vercel CLI | Deployment tool | Links the project, configures private storage and manages releases. |
| Railway connector | Earlier setup only | Created a separate project, service, domain and volume. No FlexWars release was sent there. |
