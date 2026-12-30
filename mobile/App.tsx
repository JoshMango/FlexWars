import { Social, Session } from "./src/app/Social";
import { Catalog } from "./src/app/Catalog";
import { Welcome } from "./src/app/Welcome";
import { Pressable, FeedbackProvider } from "./src/app/feedback";
import React, { useCallback, useState, useRef } from "react";
import {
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
import { read, write } from "./src/data/storage";
import { Save, Match, fresh } from "./src/data/profile";
import { Battle } from "./src/app/Battle";
import { Train } from "./src/app/Train";
import { Studio } from "./src/app/Studio";
import { Log } from "./src/app/Log";
import {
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
const tabs = ["Train", "Battle", "Create", "Catalog", "Social"] as const;
type Route =
  | (typeof tabs)[number]
  | "Settings"
  | "Record"
  | "Replay"
  | "Tutorial"
  | "Practice";
function load(): Save {
  const data = read();
  if (data) {
    const profile = JSON.parse(data);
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
      const next = typeof update === "function" ? update(ref.current) : update;
      try {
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
  const [session, connect] = useState<Session>();
  const [destination] = useState(() => {
    const view =
      Platform.OS === "web"
        ? new URLSearchParams(window.location.search).get("view")
        : null;
    return (
      [...tabs, "Tutorial" as const].find((k) => k.toLowerCase() === view) ??
      "Battle"
    );
  });
  const [tab, go] = useState<Route>(
    s.registeredHere ? destination : "Tutorial",
  );
  const [launching, setLaunching] = useState(!s.registeredHere);
  const [last, back] = useState<Route>("Battle");
  const [record, select] = useState<Match>();
  const exit = () => go(last);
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
            onPress={() => go(k)}
            style={[styles.item, active && { backgroundColor: accent }]}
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
  if (tab === "Tutorial" || tab === "Catalog" || tab === "Practice")
    return (
      <Theme.Provider value={palette}>
        <FeedbackProvider s={s}>
          <SafeAreaView
            edges={tab === "Catalog" ? undefined : ["left", "right"]}
            style={{ flex: 1, backgroundColor: bg }}
          >
            <StatusBar
              barStyle={palette.light ? "dark-content" : "light-content"}
            />
            {warnings}
            {tab === "Catalog" ? (
              <Catalog s={s} save={save} done={() => go("Create")} />
            ) : (
              <Welcome
                s={s}
                save={save}
                practice={tab === "Practice"}
                leave={() => {
                  if (tab === "Practice") go("Train");
                  else {
                    if (s.intro) save({ ...s, intro: false });
                    go(
                      launching && destination !== "Tutorial"
                        ? destination
                        : "Battle",
                    );
                    setLaunching(false);
                  }
                }}
                catalog={() => {
                  setLaunching(false);
                  go("Catalog");
                }}
              />
            )}
          </SafeAreaView>
        </FeedbackProvider>
      </Theme.Provider>
    );
  if (arena)
    return (
      <Theme.Provider value={palette}>
        <FeedbackProvider s={s}>
          <StatusBar
            barStyle={palette.light ? "dark-content" : "light-content"}
          />
          <Battle
            s={s}
            save={save}
            replay={tab === "Replay" ? record : undefined}
            exit={() => go("Record")}
            studio={() => go("Create")}
            open={open}
            navigation={navigation}
            warnings={warnings}
          />
        </FeedbackProvider>
      </Theme.Provider>
    );
  return (
    <Theme.Provider value={palette}>
      <FeedbackProvider s={s}>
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
              {wide && navigation}
              <View style={[u.row, { gap: wide ? 10 : 1 }]}>
                <View style={[u.row, { marginRight: 7, gap: 5 }]}>
                  <Icon id="coin" color={gold} size={18} />
                  <T color={gold} face="title" size={18}>
                    {s.gold}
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
            </View>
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
                        ...(tab === "Record" || tab === "Settings"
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
                {tab === "Social" ? (
                  <Social
                    s={s}
                    save={save}
                    session={session}
                    set={(active) => {
                      connect(active);
                      if (!!active !== !!ref.current.registeredHere)
                        save((current) => ({
                          ...current,
                          registeredHere: !!active,
                        }));
                    }}
                    enter={() => go("Battle")}
                  />
                ) : tab === "Create" ? (
                  <Studio s={s} save={save} catalog={() => go("Catalog")} />
                ) : tab === "Train" ? (
                  <Train s={s} save={save} practice={() => go("Practice")} />
                ) : tab === "Record" ? (
                  <Log
                    s={s}
                    save={save}
                    exit={exit}
                    enter={() => go("Battle")}
                    play={(m) => {
                      select(m);
                      go("Replay");
                    }}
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
            {!wide && (
              <View style={{ paddingVertical: 8, paddingHorizontal: 10 }}>
                {navigation}
              </View>
            )}
          </SafeAreaView>
        </View>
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
