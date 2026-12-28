import React, { useCallback, useState, useRef } from "react";
import {
  View,
  StatusBar,
  Pressable,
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
const tabs = ["Train", "Battle", "Create"] as const;
type Route = (typeof tabs)[number] | "Settings" | "Record" | "Replay";
function load(): Save {
  const data = read();
  if (data) {
    const profile = JSON.parse(data);
    if (profile.version !== 1) throw Error("Unknown save format");
    return profile;
  }
  const guest = fresh();
  write(JSON.stringify(guest));
  return guest;
}
function Game() {
  const [s, set] = useState(load),
    ref = useRef(s);
  const palette = s.settings.light ? lightTheme : darkTheme;
  const { u, accent, bg, gold, muted, pink, line } = palette;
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
  const [tab, go] = useState<Route>("Battle");
  const [last, back] = useState<Route>("Battle");
  const [record, select] = useState<Match>();
  const exit = () => go(last);
  function open(page: Route) {
    if (tab === "Battle" || tab === "Create" || tab === "Train") back(tab);
    go(page);
  }
  return (
    <Theme.Provider value={palette}>
      <View style={{ flex: 1, backgroundColor: palette.outer }}>
        <SafeAreaView style={[styles.page, { backgroundColor: bg }]}>
          <StatusBar
            barStyle={palette.light ? "dark-content" : "light-content"}
          />
          <View
            style={[u.row, { paddingLeft: 17, paddingRight: 6, height: 55 }]}
          >
            <T face="italic" size={31} style={{ letterSpacing: -0.65 }}>
              FLEX
              <T face="italic" size={31} color={accent}>
                WARS
              </T>
            </T>
            <View style={[u.row, { gap: 1 }]}>
              <View style={[u.row, { marginRight: 7, gap: 5 }]}>
                <Icon id="coin" color={gold} size={18} />
                <T color={gold} face="title" size={18}>
                  {s.gold}
                </T>
              </View>
              <Action id="log" label="Fight record" go={() => open("Record")} />
              <Action
                id="settings"
                label="Settings"
                go={() => open("Settings")}
              />
            </View>
          </View>
          {error && (
            <T color={pink}>Storage unavailable. Free space and retry.</T>
          )}
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              key={tab}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {tab === "Battle" || tab === "Replay" ? (
                <Battle
                  s={s}
                  save={save}
                  replay={tab === "Replay" ? record : undefined}
                  exit={() => go("Record")}
                  studio={() => go("Create")}
                />
              ) : tab === "Create" ? (
                <Studio s={s} save={save} />
              ) : tab === "Train" ? (
                <Train s={s} save={save} />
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
                    {(["Dark", "Light"] as const).map((mode) => (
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
                            save({ ...s, settings: { ...s.settings, [k]: v } })
                          }
                        />
                      </View>
                    ),
                  )}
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
                  <T color={muted}>Local guest · Saved on this device</T>
                </View>
              )}
            </ScrollView>
          </KeyboardAvoidingView>
          <View
            style={[
              styles.nav,
              { backgroundColor: palette.nav, borderTopColor: line },
            ]}
          >
            {tabs.map((k) => {
              const c = tab === k ? accent : muted;
              return (
                <Pressable
                  key={k}
                  accessibilityRole="tab"
                  accessibilityLabel={k}
                  accessibilityState={{ selected: tab === k }}
                  style={styles.item}
                  onPress={() => go(k)}
                >
                  <View
                    style={{
                      position: "absolute",
                      top: 0,
                      width: 48,
                      height: 3,
                      backgroundColor: tab === k ? accent : "transparent",
                    }}
                  />
                  <Icon id={k} color={c} size={23} />
                  <Label color={c}>{k}</Label>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </View>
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
    <SafeAreaProvider style={{ backgroundColor: "#080716" }}>
      {ok || err ? (
        <Game />
      ) : (
        <View style={styles.page}>
          <T color={darkTheme.ink}>FlexWars</T>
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
    backgroundColor: darkTheme.bg,
  },
  nav: {
    flexDirection: "row",
    borderTopWidth: 1,

    height: 65,
  },
  item: { flex: 1, justifyContent: "center", alignItems: "center", gap: 3 },
});
