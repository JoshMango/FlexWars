import { switchProfile, useCloudSave } from "./src/data/cloud";
import { WebFrame } from "./src/app/WebFrame";
import { TriviaClash } from "./src/app/TriviaClash";
import { Study } from "./src/app/Study";
import { History, useReports, useDefenses } from "./src/app/History";
import {
  Coach,
  Invite,
  Send,
  linkId,
  Model,
  Items,
  Upgrades,
} from "./src/app/Challenge";
import { migrate, landing } from "./src/game/challenge";
import { Social, Session, restoreSession } from "./src/app/Social";
import { Catalog } from "./src/app/Catalog";
import { Welcome } from "./src/app/Welcome";
import { Pressable, FeedbackProvider } from "./src/app/feedback";
import React, { useCallback, useState, useRef } from "react";
import {
  Linking,
  View,
  StatusBar,
  ScrollView,
  Switch,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import {
  read,
  write,
  readSession,
  writeSession,
  saveKey,
} from "./src/data/storage";
import { Save, Match, fresh } from "./src/data/profile";
import { Battle } from "./src/app/Battle";
import { Train } from "./src/app/Train";
import { Studio } from "./src/app/Studio";
import { Log } from "./src/app/Log";
import {
  Button,
  Action,
  T,
  Icon,
  Heading,
  Label,
  darkTheme,
  lightTheme,
  Theme,
} from "./src/app/ui";
import {
  useWide,
  useBrowserTheme,
  BrowserOptions,
  TemporarySaveWarning,
} from "./src/app/browser";
const tabs = ["Train", "Battle", "Shop", "Leaderboard", "Social"] as const;
const web = Platform.OS === "web";
export type Route =
  | "Items"
  | "Clash"
  | "Study"
  | "Level Up"
  | "Build"
  | "Attack Log"
  | "Defense Log"
  | (typeof tabs)[number]
  | "Invite"
  | "Coach"
  | "Share"
  | "Create"
  | "Friends"
  | "Public"
  | "Account"
  | "Settings"
  | "Record"
  | "Replay"
  | "Tutorial"
  | "Practice";
function load(): Save {
  const data = read();
  if (data) {
    const profile = migrate(JSON.parse(data));
    if (profile.version !== 1) throw Error("Unknown save format");
    profile.settings.light ??= true;
    return profile;
  }
  const guest = fresh();
  write(JSON.stringify(guest));
  return guest;
}
function Game() {
  const [s, set] = useState(load),
    ref = useRef(s);
  const wide = useWide();
  const palette = s.settings.light ? lightTheme : darkTheme;
  const { u, accent, bg, gold, muted, pink, line } = palette;
  useBrowserTheme(bg);
  const [error, report] = useState(false);
  const save = useCallback(
    (update: Save | ((current: Save) => Save)) => {
      if (typeof update !== "function" && ref.current !== s) return;
      const value = typeof update === "function" ? update(ref.current) : update;
      if (value === ref.current) return;
      const next = { ...value, revision: ref.current.revision + 1 };
      try {
        if (Platform.OS === "web") {
          const raw = read();
          if (raw && (JSON.parse(raw).revision ?? 0) !== ref.current.revision) {
            const latest = migrate(JSON.parse(raw));
            ref.current = latest;
            set(latest);
            return;
          }
        }
        write(JSON.stringify(next));
        ref.current = next;
        set(next);
        report(false);
      } catch {
        report(true);
      }
    },
    [s],
  );
  const [session, setSessionState] = useState<Session>();
  const sessionRef = useRef<Session | undefined>(undefined);
  const authSeq = useRef(0);
  const connect = useCallback((next?: Session, persist = true) => {
    authSeq.current += 1;
    if (web && (next?.id !== sessionRef.current?.id || !next)) {
      const nextSave = switchProfile(next, ref.current);
      if (nextSave) {
        ref.current = nextSave;
        set(nextSave);
      }
    }
    sessionRef.current = next;
    setSessionState(next);
    if (persist) writeSession(next?.token ?? null);
  }, []);
  const restore = useCallback(
    (token: string) => {
      if (sessionRef.current?.token === token) return;
      const seq = ++authSeq.current;
      void restoreSession(token).then((result) => {
        if (authSeq.current !== seq) return;
        if (result.kind === "ok") connect(result.session, true);
        else if (result.kind === "invalid") connect(undefined, true);
      });
    },
    [connect],
  );
  React.useEffect(() => {
    const token = readSession();
    if (token) restore(token);
  }, [restore]);

  const syncStatus = useCloudSave(s, session);
  useReports(s, save, session);
  const [pip, page] = useState<"Design" | "Level Up" | "Build">("Design");
  const [ready, mark] = useState(Platform.OS === "web");
  const [pending, invite] = useState<string | undefined>(() =>
    Platform.OS === "web" ? linkId(location.href) : undefined,
  );
  const [stack, navigate] = useState<Route[]>(() => {
    const view =
      Platform.OS === "web"
        ? new URLSearchParams(location.search).get("view")
        : null;
    const route =
      view === "log"
        ? "Defense Log"
        : view === "catalog"
          ? "Shop"
          : [...tabs, "Create" as const, "Tutorial" as const].find(
              (k) => k.toLowerCase() === view,
            );
    return [
      pending !== undefined
        ? "Invite"
        : landing(s) === "Battle"
          ? (route ?? "Battle")
          : landing(s),
    ];
  });
  const tab = stack[stack.length - 1];
  const defenses = useDefenses(s, session, tab === "Defense Log");
  const [expanded, show] = useState(true);
  const [bots, choose] = useState(false);
  const go = useCallback((to: Route) => {
    choose(false);
    navigate((pages) => {
      const current = pages.at(-1);
      if (
        !web ||
        ["Tutorial", "Invite", "Coach", "Practice"].includes(current!) ||
        ["Tutorial", "Invite", "Coach"].includes(to)
      )
        return [to];
      if (current === to) return pages;
      return [...pages.slice(-30), to];
    });
  }, []);
  const pop = () => {
    choose(false);
    navigate((pages) => (pages.length > 1 ? pages.slice(0, -1) : ["Battle"]));
  };
  const hasBack = stack.length > 1 || tab !== "Battle";
  React.useEffect(() => {
    if (Platform.OS === "web") {
      const update = () => {
        const id = linkId(location.href);
        invite(id);
        go(id === undefined ? landing(ref.current) : "Invite");
      };
      const sync = (e: StorageEvent) => {
        if (e.key === saveKey() && e.newValue) {
          const latest = migrate(JSON.parse(e.newValue));
          ref.current = latest;
          set(latest);
        } else if (e.key === "flexwars.session.v1") {
          if (e.newValue) restore(e.newValue);
          else connect(undefined, false);
        }
      };
      window.addEventListener("popstate", update);
      window.addEventListener("storage", sync);
      return () => {
        window.removeEventListener("popstate", update);
        window.removeEventListener("storage", sync);
      };
    }
    const handle = ({ url }: { url: string }) => {
      const id = linkId(url);
      if (id !== undefined) {
        invite(id);
        go("Invite");
      }
    };
    const sub = Linking.addEventListener("url", handle);
    Linking.getInitialURL()
      .then((url) => {
        if (url) handle({ url });
      })
      .catch(() => {})
      .finally(() => mark(true));
    return () => sub.remove();
  }, [connect, go, restore]);
  const clearLink = useCallback(() => {
    if (
      Platform.OS === "web" &&
      location.protocol !== "file:" &&
      location.pathname.startsWith("/c/")
    )
      history.replaceState(null, "", "/");
    invite(undefined);
  }, []);
  const accept = useCallback(() => {
    clearLink();
    go(landing(ref.current));
  }, [clearLink, go]);
  const [celebrate, cheer] = useState(false);
  const [last, back] = useState<Route>("Battle");
  const [record, select] = useState<Match>();
  const exit = () => (web ? pop() : go(last));
  if (!ready) return <View style={{ flex: 1, backgroundColor: bg }} />;
  function open(page: Route) {
    if (
      tab === "Battle" ||
      tab === "Create" ||
      tab === "Train" ||
      tab === "Social"
    )
      back(tab);
    go(page);
  }

  const arena = tab === "Battle" || tab === "Replay";
  const navigation = (
    <View
      style={[
        styles.nav,
        { backgroundColor: palette.nav, shadowColor: "#063040" },
        wide && { width: 480, maxWidth: 480, height: 48 },
      ]}
    >
      {tabs.map((k) => {
        const active = tab === k || (k === "Battle" && tab === "Replay"),
          c = active ? bg : muted;
        return (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityLabel={k}
            accessibilityState={{ selected: active }}
            onPress={() => go(k === "Battle" && s.journey ? landing(s) : k)}
            style={[
              styles.item,
              k === "Leaderboard" && { flex: 1.65 },
              active && { backgroundColor: accent },
            ]}
          >
            {wide && <Icon id={k} color={c} size={18} />}
            <T
              numberOfLines={1}
              adjustsFontSizeToFit
              color={c}
              size={wide ? 15 : 14}
            >
              {k}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
  const warnings = (
    <>
      <TemporarySaveWarning />
      {error && <T color={pink}>Storage unavailable. Free space and retry.</T>}
    </>
  );
  const sub = web
    ? tab === "Build" || tab === "Level Up"
      ? tab
      : "Design"
    : pip;
  const design = tab === "Create" || tab === "Build" || tab === "Level Up";
  const store = tab === "Shop" || tab === "Items";
  const play = (m: Match) => {
    select(m);
    go("Replay");
  };
  const leave = () => {
    save({ ...s, battle: null, journey: undefined });
    go("Battle");
  };
  function content() {
    if (tab === "Tutorial" || store || tab === "Practice")
      return (
        <>
          <SafeAreaView
            edges={store ? undefined : ["left", "right"]}
            style={{ flex: 1, backgroundColor: bg }}
          >
            <StatusBar
              barStyle={palette.light ? "dark-content" : "light-content"}
            />
            {warnings}
            {store ? (
              <Catalog
                itemsPage={tab === "Items"}
                s={s}
                save={save}
                studio={() => go("Create")}
                done={() => {
                  if (s.journey?.stage === "design") {
                    save({
                      ...s,
                      battle: null,
                      journey: undefined,
                      invitedBy: s.journey.snapshot.owner,
                    });
                    cheer(true);
                  }
                  go("Battle");
                }}
              />
            ) : (
              <Welcome
                s={s}
                save={save}
                practice={tab === "Practice"}
                leave={() => {
                  if (tab === "Practice") go("Train");
                  else {
                    if (s.intro) save({ ...s, intro: false });
                    go("Battle");
                  }
                }}
                catalog={() => {
                  go("Shop");
                }}
              />
            )}
          </SafeAreaView>
        </>
      );
    if (web && tab === "Clash") return <TriviaClash s={s} />;
    if (arena)
      return (
        <>
          <StatusBar
            barStyle={palette.light ? "dark-content" : "light-content"}
          />
          <Battle
            s={s}
            save={save}
            replay={tab === "Replay" ? record : undefined}
            webBot={web && bots}
            hideBot={() => choose(false)}
            exit={() => (web ? pop() : go("Record"))}
            studio={() => go("Create")}
            open={open}
            navigation={web ? null : navigation}
            celebrate={celebrate}
            warnings={warnings}
          />
        </>
      );
    return (
      <>
        <View style={{ flex: 1, backgroundColor: palette.outer }}>
          <SafeAreaView
            style={[
              styles.page,
              { backgroundColor: bg },
              wide && { maxWidth: 1280 },
            ]}
          >
            <StatusBar
              barStyle={palette.light ? "dark-content" : "light-content"}
            />
            {!web && (
              <View
                style={[
                  u.row,
                  { paddingLeft: 17, paddingRight: 6, height: 55 },
                  wide && {
                    height: 84,
                    paddingHorizontal: 32,
                    borderBottomWidth: 1,
                    borderBottomColor: line,
                  },
                ]}
              >
                <T
                  face="italic"
                  size={wide ? 39 : 31}
                  style={{ letterSpacing: -0.65 }}
                >
                  FLEX
                  <T face="italic" size={wide ? 39 : 31} color={accent}>
                    WARS
                  </T>
                </T>
                {wide && pending === undefined && navigation}
                {pending === undefined && (
                  <View style={[u.row, { gap: wide ? 10 : 1 }]}>
                    <View style={[u.row, { marginRight: 7, gap: 5 }]}>
                      <Icon id="coin" color={gold} size={18} />
                      <T color={gold} face="title" size={18}>
                        {s.points} pts
                      </T>
                    </View>
                    <Action
                      id="log"
                      label="Fight record"
                      go={() => open("Record")}
                    />
                    <Action
                      id="settings"
                      label="Settings"
                      go={() => open("Settings")}
                    />
                  </View>
                )}
              </View>
            )}
            {warnings}
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
              <ScrollView
                key={tab}
                contentContainerStyle={
                  wide
                    ? {
                        flexGrow: 1,
                        justifyContent: "center",
                        paddingVertical: 24,
                        ...(!(tab === "Train" || design)
                          ? {
                              width: "100%",
                              alignSelf: "center",
                              maxWidth: 640,
                            }
                          : {}),
                      }
                    : undefined
                }
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {tab === "Attack Log" || tab === "Defense Log" ? (
                  <History
                    key={tab}
                    defense={tab === "Defense Log"}
                    feed={defenses}
                    s={s}
                    play={play}
                  />
                ) : tab === "Share" ? (
                  <Send
                    s={s}
                    save={save}
                    session={session}
                    exit={() => go("Battle")}
                  />
                ) : tab === "Invite" ? (
                  <Invite
                    key={pending}
                    id={pending ?? ""}
                    s={s}
                    save={save}
                    session={session}
                    enter={accept}
                    account={() => go("Account")}
                    exit={accept}
                  />
                ) : tab === "Coach" ? (
                  <Coach
                    s={s}
                    save={save}
                    finish={() => go("Battle")}
                    exit={() => {
                      save({ ...s, battle: null, journey: undefined });
                      go("Battle");
                    }}
                  />
                ) : [
                    "Social",
                    "Leaderboard",
                    "Account",
                    "Friends",
                    "Public",
                  ].includes(tab) ? (
                  <Social
                    syncStatus={syncStatus}
                    page={tab}
                    navigate={go}
                    pending={pending !== undefined}
                    s={s}
                    save={save}
                    session={session}
                    set={(active) => {
                      connect(active);
                      if (active && pending !== undefined) go("Invite");
                      if (!!active !== !!ref.current.registeredHere)
                        save((current) => ({
                          ...current,
                          registeredHere: !!active,
                        }));
                    }}
                    enter={() => go("Battle")}
                  />
                ) : design ? (
                  <View>
                    {!web && (
                      <View
                        style={[
                          u.row,
                          {
                            padding: 12,
                            maxWidth: 550,
                            width: "100%",
                            alignSelf: "center",
                          },
                        ]}
                      >
                        {(["Design", "Level Up", "Build"] as const).map((k) => (
                          <Button
                            key={k}
                            title={k}
                            style={{ flex: 1 }}
                            color={pip === k ? accent : palette.panel}
                            onPress={() => page(k)}
                          />
                        ))}
                      </View>
                    )}
                    {sub === "Design" ? (
                      <Studio s={s} save={save} catalog={() => go("Shop")} />
                    ) : (
                      <View
                        style={[
                          u.pad,
                          { maxWidth: 550, width: "100%", alignSelf: "center" },
                        ]}
                      >
                        <Model fighter={s.fighter} s={s} />
                        {sub === "Level Up" ? (
                          <Upgrades s={s} save={save} />
                        ) : (
                          <Items s={s} save={save} />
                        )}
                        <Button title="Open shop" onPress={() => go("Shop")} />
                      </View>
                    )}
                  </View>
                ) : tab === "Study" && web ? (
                  <Study
                    key={session?.id ?? "guest"}
                    s={s}
                    save={save}
                    user={session?.id}
                  />
                ) : tab === "Train" ? (
                  <Train s={s} save={save} practice={() => go("Practice")} />
                ) : tab === "Record" ? (
                  <Log
                    s={s}
                    save={save}
                    exit={exit}
                    enter={() => go("Battle")}
                    play={play}
                  />
                ) : (
                  <View style={u.pad}>
                    <Heading title="SETTINGS" kicker={s.guest} close={exit} />
                    <Label>Appearance</Label>
                    <View style={u.row}>
                      {(["Light", "Dark"] as const).map((mode) => (
                        <Pressable
                          key={mode}
                          accessibilityRole="button"
                          accessibilityState={{
                            selected: palette.light === (mode === "Light"),
                          }}
                          accessibilityLabel={mode + " mode"}
                          onPress={() =>
                            save({
                              ...s,
                              settings: {
                                ...s.settings,
                                light: mode === "Light",
                              },
                            })
                          }
                          style={[
                            u.button,
                            {
                              flex: 1,
                              backgroundColor:
                                palette.light === (mode === "Light")
                                  ? accent
                                  : palette.panel,
                              borderWidth: 1,
                              borderColor: line,
                            },
                          ]}
                        >
                          <T
                            face="title"
                            size={19}
                            color={
                              palette.light === (mode === "Light")
                                ? bg
                                : palette.ink
                            }
                          >
                            {mode}
                          </T>
                        </Pressable>
                      ))}
                    </View>
                    {(["fast", "mute", "reduced", "lite"] as const).map(
                      (k, i) => (
                        <View key={k} style={[u.row, { minHeight: 50 }]}>
                          <T size={18}>
                            {
                              [
                                "2× playback",
                                "Silent mode",
                                "Reduced motion · skip shots",
                                "Lightweight graphics",
                              ][i]
                            }
                          </T>
                          <Switch
                            accessibilityLabel={k}
                            trackColor={{ true: accent }}
                            value={s.settings[k]}
                            onValueChange={(v) =>
                              save({
                                ...s,
                                settings: { ...s.settings, [k]: v },
                              })
                            }
                          />
                        </View>
                      ),
                    )}
                    <BrowserOptions mutedAudio={s.settings.mute} />
                    <Label>How to play</Label>
                    <T>
                      Start with 12 HP. Both moves land together. After three
                      rounds, higher HP wins. Equal HP is a draw.
                    </T>
                    <T>
                      Basic Attack and Skill build 2 energy each. Skill guards 4
                      damage and needs a round to recover. Fully guard a hit to
                      return 2 damage once per fight.
                    </T>
                    <T>
                      Spend 4 energy for a 7 damage Ultimate. Finish your first
                      exhibition to earn the crown, even on a draw or loss.
                    </T>
                    {Platform.OS !== "web" && (
                      <T color={muted}>Local guest · Saved on this device</T>
                    )}
                  </View>
                )}
              </ScrollView>
            </KeyboardAvoidingView>
            {!web && !wide && pending === undefined && (
              <View style={{ paddingVertical: 8, paddingHorizontal: 10 }}>
                {navigation}
              </View>
            )}
          </SafeAreaView>
        </View>
      </>
    );
  }
  const framed =
    web &&
    pending === undefined &&
    !["Tutorial", "Practice", "Invite", "Coach"].includes(tab);
  return (
    <Theme.Provider value={palette}>
      <FeedbackProvider s={s}>
        {framed ? (
          <WebFrame
            unread={defenses.unread}
            tab={tab}
            session={session}
            s={s}
            go={(to) => go(to === "Battle" && s.journey ? landing(s) : to)}
            back={hasBack ? pop : undefined}
            leave={leave}
            open={expanded}
            show={show}
            bot={() => choose((v) => !v)}
          >
            {content()}
          </WebFrame>
        ) : (
          content()
        )}
      </FeedbackProvider>
    </Theme.Provider>
  );
}
export default function App() {
  const [ok, err] = useFonts({
    title: require("@expo-google-fonts/barlow-condensed/800ExtraBold/BarlowCondensed_800ExtraBold.ttf"),
    italic: require("@expo-google-fonts/barlow-condensed/900Black_Italic/BarlowCondensed_900Black_Italic.ttf"),
    body: require("@expo-google-fonts/barlow/600SemiBold/Barlow_600SemiBold.ttf"),
  });
  return (
    <SafeAreaProvider style={{ backgroundColor: lightTheme.bg }}>
      {ok || err ? (
        <Game />
      ) : (
        <View style={styles.page}>
          <T color={lightTheme.ink}>FlexWars</T>
        </View>
      )}
    </SafeAreaProvider>
  );
}
const styles = StyleSheet.create({
  page: {
    flex: 1,
    width: "100%",
    maxWidth: 490,
    alignSelf: "center",
    backgroundColor: lightTheme.bg,
  },

  nav: {
    flexDirection: "row",
    height: 54,
    padding: 5,
    borderRadius: 30,
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 12,
    elevation: 5,
  },
  item: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 26,
  },
});
