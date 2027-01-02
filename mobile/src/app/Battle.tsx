import { recordWebMatch } from "../game/webHistory";
import { buildOf, locked } from "../game/challenge";
import { Pressable } from "./feedback";
import { OrbitPad, useOrbit } from "../arena/Orbit";
import React from "react";
import { useWide } from "./browser";
import { ShareCode } from "./ShareCode";
import { returnCode } from "../game/returns";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  View,
  Platform,
  useWindowDimensions,
  Modal,
  ScrollView,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Arena } from "../arena/Arena";
import { cues, usePlayback } from "../arena/playback";
import { act, fight, Match, Save } from "../data/profile";
import { Move, kit, start, powerFor } from "../game/duel";
import { Icon, T, Label, Button, useTheme } from "./ui";
import { Meter, Moves } from "./CombatControls";
export type Screen = {
  s: Save;
  save: (next: Save | ((current: Save) => Save)) => void;
};
export function Battle({
  s,
  save,
  replay,
  exit,
  studio,
  navigation,
  open,
  webBot,
  hideBot,
  celebrate,
  warnings,
}: Screen & {
  replay?: Match;
  exit: () => void;
  studio: () => void;
  navigation: React.ReactNode;
  open: (
    route:
      | "Record"
      | "Settings"
      | "Social"
      | "Tutorial"
      | "Share"
      | "Friends"
      | "Public"
      | "Coach"
      | "Shop"
      | "Train",
  ) => void;
  webBot: boolean;
  hideBot: () => void;
  celebrate: boolean;
  warnings: React.ReactNode;
}) {
  const { u, muted, ink, bg, panel, accent, gold, pink, reward, light } =
    useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { top, bottom } = insets;
  const web = Platform.OS === "web";
  const saved = replay ?? s.battle ?? fight(s);
  // Only the live bot view follows wardrobe edits. Resolve with the original stats.
  const live =
    web &&
    !replay &&
    (saved.mode === "exhibition" || saved.mode === "practice");
  const m = live && !saved.log.length ? { ...saved, player: s.fighter } : saved;
  const reply = m.id !== 0 && m.mode === "local defense" ? returnCode(m) : null;
  const { fast, reduced, lite } = s.settings;
  const { play, busy, shot, skip } = usePlayback(
    s.settings,
    web && replay?.id === 0 ? replay.log : undefined,
  );
  const last = m.log[m.log.length - 1],
    result = last?.result;
  const [p, e] = busy
    ? m.log[(shot.round ?? m.log.length) - 1].before
    : (last?.after ?? start(m.builds));
  const [reviewing, review] = React.useState(false);
  const look = live && !(busy && reviewing) ? s.fighter : m.player;
  const actors = [look, m.enemy.fighter] as const;
  const enemy = actors[1];
  const incoming = m.enemy.plan[m.log.length];
  function commit(move: Move) {
    const next = act(s, m, move);
    if (s === next) return;
    save(web ? recordWebMatch(s, next) : next);
    if (web) review(false);
    play(cues(next.battle!.log.slice(-1)));
  }

  const wide = useWide();
  const orbit = useOrbit();
  const [menu, toggle] = React.useState(false);
  const space =
    height -
    top -
    bottom -
    (web ? (width < 700 ? 103 : height < 500 ? 50 : 70) : 0);
  const compact = space < 720,
    short = space < 500,
    large = width >= 900 && space >= 820;
  const tiny = web && width < 390;
  const gutter = wide ? Math.min(width * 0.06, 100) : width < 370 ? 10 : 16;
  const diameter = short ? 42 : compact ? 56 : large ? 92 : 72;
  const actor = shot ? actors[shot.actor] : null;
  const mode = replay
    ? m.id === 0
      ? "Unverified defense replay"
      : "Local replay"
    : m.mode === "exhibition"
      ? "1v1 vs bot · Vesper"
      : m.mode === "practice"
        ? "Bot · Level practice"
        : m.mode === "challenge"
          ? "Saved defense · Local"
          : "Local defense";
  const round = shot?.round ?? Math.min(3, m.log.length + 1);
  const fade = bg + "00";
  const barHeight = short ? 44 : large ? 76 : 54;
  const [sceneHeight, measure] = React.useState(height);

  const j = !replay ? s.journey : undefined;
  const previous = j?.first?.log.at(-1);
  const [localBot, setBot] = React.useState(false);
  const bot = web ? webBot : localBot,
    choose = web ? hideBot : setBot;
  const types = (
    <View
      style={[
        u.row,
        {
          alignSelf: "center",
          backgroundColor: panel,
          borderRadius: 30,
          padding: 3,
          width: "100%",
          maxWidth: 438,
          gap: 0,
        },
      ]}
    >
      {(["Bot", "Friends", "Public", "My Pip"] as const).map((k, i) => {
        const selected =
          !i && (m.mode === "practice" || m.mode === "exhibition");
        return (
          <Pressable
            key={k}
            accessibilityRole="button"
            accessibilityLabel={k}
            onPress={() => {
              toggle(false);
              if (k === "My Pip") studio();
              else if (k === "Bot") choose(!bot);
              else open(k);
            }}
            style={{
              flex: 1,
              borderRadius: 22,
              backgroundColor: selected ? accent : panel,
              minHeight: compact ? 34 : 40,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <T color={selected ? bg : i === 3 ? accent : ink} size={16}>
              {k}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
  const nav = !busy && !wide && (
    <View style={{ paddingHorizontal: 10, paddingTop: compact ? 4 : 12 }}>
      {navigation}
    </View>
  );
  return (
    <View
      style={{ flex: 1, backgroundColor: bg }}
      onLayout={(event) => measure(event.nativeEvent.layout.height)}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Arena
          orbit={orbit.view}
          height={sceneHeight}
          light={light}
          fighters={[look, enemy]}
          reduced={reduced}
          lite={lite}
          shot={shot}
          result={busy ? null : result}
        />
        <LinearGradient
          colors={[bg, bg + (light ? "cf" : "dc"), fade]}
          locations={[0, 0.53, 1]}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: top + (short ? 138 : large ? 264 : 208),
          }}
        />
        <LinearGradient
          colors={[fade, bg + "f5", bg]}
          locations={[0, 0.55, 1]}
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height:
              bottom +
              (busy ? 155 : short ? 100 : compact ? 202 : wide ? 230 : 260),
          }}
        />
      </View>
      <View
        style={{
          flex: 1,
          paddingTop: top,
          paddingBottom: bottom + (wide ? 16 : 7),
          paddingHorizontal: Math.max(insets.left, insets.right),
        }}
      >
        <View style={{ paddingHorizontal: gutter }}>
          <View style={[u.row, { height: barHeight }]}>
            <View
              style={{
                flex: 1,
                flexDirection: wide ? "row" : "column",
                alignItems: wide ? "center" : "flex-start",
                gap: wide ? 14 : 0,
              }}
            >
              {!web && !short && (
                <T face="italic" size={wide ? 32 : 22}>
                  FLEX
                  <T face="italic" size={wide ? 32 : 22} color={accent}>
                    WARS
                  </T>
                </T>
              )}
              <T color={muted} size={wide ? 14 : 12} numberOfLines={1}>
                {mode}
              </T>
            </View>
            {wide && !short && !busy && navigation}
            <View
              style={[
                u.row,
                {
                  justifyContent: "flex-end",
                  flex: wide ? 1 : undefined,
                  gap: width < 1140 ? 4 : 12,
                },
              ]}
            >
              {!busy && (
                <>
                  {!replay && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Share challenge"
                      onPress={() => open("Share")}
                      style={[
                        u.row,
                        {
                          borderRadius: 23,
                          paddingHorizontal: 10,
                          minHeight: 40,
                          gap: 5,
                          backgroundColor: accent,
                        },
                      ]}
                    >
                      <Icon id="link" size={17} color={bg} />
                      <T size={14} color={bg}>
                        {width < 380 || (wide && width < 1070) || short
                          ? "Share"
                          : "Share challenge"}
                      </T>
                    </Pressable>
                  )}
                  <Pressable
                    accessibilityLabel="Toggle double speed"
                    accessibilityRole="button"
                    accessibilityState={{ selected: fast }}
                    onPress={() =>
                      save({ ...s, settings: { ...s.settings, fast: !fast } })
                    }
                    style={[u.row, { gap: 4, minHeight: 44, minWidth: 44 }]}
                  >
                    <Icon id="speed" size={19} color={fast ? accent : ink} />
                    <T size={17} color={fast ? accent : ink}>
                      {fast ? "2×" : "1×"}
                    </T>
                  </Pressable>
                  {!web && (
                    <Pressable
                      accessibilityLabel="Battle menu"
                      accessibilityRole="button"
                      onPress={() => toggle(true)}
                      style={[
                        u.action,
                        { borderRadius: 24, backgroundColor: panel },
                      ]}
                    >
                      <Icon id="menu" />
                    </Pressable>
                  )}
                </>
              )}
            </View>
          </View>
          {warnings}
          {!web && !short && !replay && !busy && !j && (
            <View style={{ marginBottom: compact ? 2 : 9 }}>{types}</View>
          )}
          {bot && !busy && !replay && (
            <View
              style={[
                u.row,
                { maxWidth: 440, width: "100%", alignSelf: "center" },
              ]}
            >
              {locked(s) ? (
                <T>Finish this duel first.</T>
              ) : (
                <>
                  <Button
                    title="Exhibition"
                    color={panel}
                    onPress={() => {
                      choose(false);
                      save({ ...s, battle: null });
                    }}
                  />
                  <Button
                    title={"Practice · Lv " + s.level}
                    onPress={() => {
                      choose(false);
                      save({
                        ...s,
                        battle: {
                          ...fight(s),
                          mode: "practice",
                          builds: [buildOf(s), { level: 1 }],
                        },
                      });
                    }}
                  />
                </>
              )}
            </View>
          )}
          {j && !short && !busy && (
            <T size={15} color={accent} style={{ textAlign: "center" }}>
              You vs {enemy.name} · {j.offline ? "Offline · " : ""}
              {j.stage === "second" ? "Rematch" : "Saved defense"} · Lv{" "}
              {p.build?.level} vs {e.build?.level}
            </T>
          )}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              alignSelf: "center",
              width: "100%",
              maxWidth: 1200,
            }}
          >
            <Meter small={tiny} name={look.name} s={p} large={large} />
            <View
              style={{
                alignItems: "center",
                width: tiny ? 47 : large ? 132 : 68,
              }}
            >
              <T size={large ? 15 : 12} color={muted}>
                Round
              </T>
              <T face="title" size={large ? 34 : 24}>
                {round}
                <T color={muted} size={large ? 22 : 16}>
                  {" "}
                  / 3
                </T>
              </T>
            </View>
            <Meter small={tiny} name={enemy.name} s={e} large={large} right />
          </View>
          {!busy && !result && (
            <View
              style={[
                { alignItems: "center", marginTop: compact ? 3 : 14 },
                short &&
                  width >= 560 && {
                    position: "absolute",
                    left: 125,
                    right: web ? 140 : 188,
                    top: 4,
                  },
              ]}
            >
              <View
                style={{
                  backgroundColor: panel,
                  borderRadius: 32,
                  paddingVertical: compact ? 5 : 9,
                  paddingHorizontal: tiny ? 7 : 16,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 7,
                  maxWidth: "100%",
                }}
              >
                <Icon id={incoming} color={pink} size={large ? 22 : 18} />
                <T
                  size={large ? 17 : 14}
                  style={{ flexShrink: 1 }}
                  numberOfLines={2}
                >
                  <T size={large ? 17 : 14} color={pink}>
                    {tiny ? "Next" : enemy.name + " intends"}
                  </T>{" "}
                  ·{" "}
                  {incoming === "ultimate"
                    ? enemy.signature
                    : kit[incoming].name}
                </T>
                <T numberOfLines={1} size={tiny ? 12 : large ? 16 : 13}>
                  {powerFor(incoming, e.build)} DMG
                  {incoming === "skill" ? " · 4 guard" : ""}
                </T>
              </View>
              {last && !short && !(web && compact) && (
                <T
                  size={13}
                  style={{
                    backgroundColor: panel,
                    borderRadius: 14,
                    paddingHorizontal: 12,
                    paddingVertical: 3,
                  }}
                >
                  Last round · You −{last.before[0].hp - p.hp} HP / {enemy.name}{" "}
                  −{last.before[1].hp - e.hp} HP
                </T>
              )}
            </View>
          )}
        </View>
        {busy ? (
          <View
            style={{
              flex: 1,
              justifyContent: "flex-end",
              paddingHorizontal: gutter,
            }}
          >
            <View style={[u.row, { paddingBottom: 10 }]}>
              <View style={{ flex: 1 }}>
                <Label color={accent}>
                  {actor?.name} · {replay ? "Replay" : "In action"}
                </Label>
                <T face="title" size={large ? 38 : 28}>
                  {shot?.move === "ultimate"
                    ? actor?.signature
                    : shot && kit[shot.move].name}
                </T>
                {shot?.counter && (
                  <T color={gold}>Reversal · 2 damage returned</T>
                )}
              </View>
              <Button title="Skip" icon="speed" onPress={skip} />
            </View>
          </View>
        ) : result ? (
          <View
            style={{
              flex: 1,
              justifyContent: "flex-end",
              alignItems: "center",
              paddingTop: 6,
              paddingHorizontal: 10,
            }}
          >
            <ScrollView
              style={{
                maxHeight: space * (short ? 0.49 : wide ? 0.49 : 0.43),
                width: "100%",
                maxWidth: 536,
                borderRadius: 24,
                backgroundColor: bg,
                flexGrow: 0,
              }}
              contentContainerStyle={{ gap: 12, padding: 16 }}
              keyboardShouldPersistTaps="handled"
            >
              <View style={u.row}>
                <T
                  face="italic"
                  size={36}
                  color={result === "Victory" ? accent : ink}
                >
                  {result.toUpperCase()}
                </T>
                <T face="title" size={23}>
                  {p.hp} – {e.hp} HP
                </T>
              </View>
              {m.earned && !replay && (
                <Pressable
                  onPress={studio}
                  style={[
                    u.row,
                    { backgroundColor: reward, borderRadius: 12, padding: 12 },
                  ]}
                >
                  <Icon id="crown" color={gold} />
                  <T color={gold}>First exhibition · Crown earned</T>
                  <Icon id="next" color={gold} />
                </Pressable>
              )}

              {previous && (
                <T>
                  First duel · {previous.result} · {previous.after[0].hp} HP
                  left. This time you dealt {m.log[0].before[1].hp - e.hp}{" "}
                  damage, previously{" "}
                  {m.log[0].before[1].hp - previous.after[1].hp}. Timing your
                  guard still matters.
                </T>
              )}
              {j && (
                <Button
                  title={previous ? "Design my Pip" : "Train for a rematch"}
                  onPress={() => {
                    save({
                      ...s,
                      journey: { ...j, stage: previous ? "design" : "quiz" },
                    });
                    open(previous ? "Shop" : "Coach");
                  }}
                />
              )}
              <View style={u.row}>
                {!j && (
                  <Button
                    title={replay ? "Close replay" : "Rematch"}
                    style={{ flex: 1 }}
                    onPress={
                      replay
                        ? exit
                        : () =>
                            save({
                              ...s,
                              battle: m.builds
                                ? {
                                    ...fight(s, m.enemy),
                                    mode: m.mode,
                                    origin: m.origin,
                                    opponent: m.opponent,
                                    builds: [buildOf(s), m.builds[1]],
                                  }
                                : fight(
                                    s,
                                    m.mode === "exhibition"
                                      ? undefined
                                      : m.enemy,
                                  ),
                            })
                    }
                  />
                )}
                {!reduced && (
                  <Button
                    title="Replay"
                    color={panel}
                    icon="play"
                    onPress={() => {
                      if (web) review(true);
                      play(cues(m.log));
                    }}
                  />
                )}
              </View>
              <Label>Round recap · HP left</Label>
              {m.log.map((r) => (
                <View key={r.round}>
                  <View style={u.row}>
                    <T>
                      {r.round} {kit[r.actions[0]].name} /{" "}
                      {kit[r.actions[1]].name}
                    </T>
                    <T color={accent}>
                      {r.after[0].hp} – {r.after[1].hp}
                    </T>
                  </View>
                  <T size={13} color={muted}>
                    {r.hits
                      .map(
                        (hit, i) =>
                          (i ? enemy.name : "You") +
                          " took " +
                          (hit.damage + r.hits[1 - i].counter) +
                          (hit.blocked ? ", blocked " + hit.blocked : "") +
                          (hit.counter ? ", Reversal +2" : ""),
                      )
                      .join("   ·   ")}
                  </T>
                  {r.hits.map((h, i) =>
                    h.perk ? (
                      <T key={i} color={accent}>
                        {actors[i].name} · {h.perk} activated
                      </T>
                    ) : null,
                  )}
                </View>
              ))}
              {reply && (
                <>
                  <Label>Send your result back</Label>
                  <T color={muted}>
                    Your friend can paste this code into Fight record to replay
                    the duel from their side.
                  </T>
                  <ShareCode code={reply} reply />
                </>
              )}
              {!replay && !j && m.mode !== "exhibition" && (
                <Button
                  title="Return to exhibition"
                  color={panel}
                  onPress={() => save({ ...s, battle: null })}
                />
              )}
            </ScrollView>
          </View>
        ) : (
          <View style={{ flex: 1, justifyContent: "flex-end" }}>
            {!lite && <OrbitPad orbit={orbit} />}
            {celebrate && s.invitedBy && !j && !s.battle && !short && (
              <Button
                title="Find your challenger in Social"
                color={panel}
                onPress={() => open("Social")}
              />
            )}
            {celebrate && !j && !s.battle && !short && (
              <View style={[u.row, { alignSelf: "center", marginBottom: 8 }]}>
                <Button
                  title="Train again"
                  color={panel}
                  onPress={() => open("Train")}
                />
                <Button
                  title="Challenge a friend"
                  onPress={() => open("Share")}
                />
              </View>
            )}
            {!short && !(web && space < 590) && (
              <View
                style={{
                  alignSelf: "center",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingVertical: 4,
                  paddingHorizontal: 13,
                  borderRadius: 18,
                  backgroundColor: panel,
                  marginBottom: compact ? 6 : 13,
                }}
              >
                <Icon
                  id={p.energy === 4 ? "ultimate" : "reversal"}
                  size={16}
                  color={accent}
                />
                <T size={large ? 15 : 12} color={accent}>
                  {p.energy === 4
                    ? look.signature + " ready"
                    : p.reversal
                      ? "Reversal · Fully guard to return 2 damage"
                      : "Reversal used"}
                </T>
              </View>
            )}
            <Moves p={p} size={diameter} compact={compact} commit={commit} />
          </View>
        )}
        {!web && !short && nav}
      </View>
      <Modal
        visible={menu}
        transparent
        animationType={reduced ? "none" : "fade"}
        onRequestClose={() => toggle(false)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            alignItems: "center",
            backgroundColor: "#0c253b77",
          }}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityLabel="Dismiss menu"
            onPress={() => toggle(false)}
          />
          <ScrollView
            style={{
              width: "100%",
              maxWidth: 460,
              flexGrow: 0,
              maxHeight: height - top,
            }}
            contentContainerStyle={{
              width: "100%",
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              padding: short ? 8 : 22,
              gap: short ? 2 : 12,
              paddingBottom: bottom + (short ? 4 : 16),
              backgroundColor: bg,
            }}
          >
            <View style={u.row}>
              <T face="title" size={27}>
                Battle menu
              </T>
              <View style={u.row}>
                <Icon id="coin" color={gold} />
                <T color={gold}>{s.points} pts</T>
              </View>
            </View>
            <Button
              title="Play tutorial"
              icon="play"
              color={panel}
              onPress={() => {
                toggle(false);
                open("Tutorial");
              }}
            />
            {(["Record", "Settings"] as const).map((k) => (
              <Pressable
                key={k}
                accessibilityLabel={
                  k === "Record" ? "Fight record" : "Settings"
                }
                accessibilityRole="button"
                style={[u.row, { minHeight: 48, gap: 16 }]}
                onPress={() => {
                  toggle(false);
                  open(k);
                }}
              >
                <Icon id={k === "Record" ? "log" : "settings"} color={accent} />
                <T size={18} style={{ flex: 1 }}>
                  {k === "Record" ? "Fight record" : "Settings"}
                </T>
                <Icon id="next" color={muted} />
              </Pressable>
            ))}
            {!short && (
              <Button
                title="Social · Find friends"
                icon="Social"
                color={panel}
                onPress={() => {
                  toggle(false);
                  open("Social");
                }}
              />
            )}
            {short && !replay && !j && types}
            {j && (
              <Button
                title="Leave challenge"
                color={panel}
                onPress={() => {
                  toggle(false);
                  save({ ...s, journey: undefined, battle: null });
                }}
              />
            )}
            {short && navigation}
            <Button title="Resume" onPress={() => toggle(false)} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
