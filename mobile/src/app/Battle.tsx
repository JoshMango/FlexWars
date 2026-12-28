import React from "react";
import { useWide } from "./browser";
import { ShareCode } from "./ShareCode";
import { returnCode } from "../game/returns";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { View, Pressable, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Arena } from "../arena/Arena";
import { cues, usePlayback } from "../arena/playback";
import { act, fight, Match, Save } from "../data/profile";
import { Move, Stats, kit, legal, moves, start } from "../game/duel";
import { Icon, T, Label, Button, useTheme } from "./ui";
function Meter({
  name,
  s,
  right = false,
}: {
  name: string;
  s: Stats;
  right?: boolean;
}) {
  const { u, pink, accent, line, aqua, muted } = useTheme();
  const barColor = right ? pink : accent;
  return (
    <View style={{ flex: 1, gap: 5 }}>
      <View style={[u.row, { flexDirection: right ? "row-reverse" : "row" }]}>
        <T numberOfLines={1} face="title" size={22} style={{ flexShrink: 1 }}>
          {name.toUpperCase()}
        </T>
        <T size={13} color={barColor}>
          {s.hp} / 12
        </T>
      </View>
      <View
        style={{
          height: 10,
          backgroundColor: line,
          borderRadius: 4,
          alignItems: right ? "flex-end" : "flex-start",
        }}
      >
        <View
          style={{
            height: 10,
            width: ((s.hp / 12) * 100 + "%") as `${number}%`,
            backgroundColor: barColor,
            borderRadius: 4,
          }}
        />
      </View>
      <View
        style={{
          flexDirection: right ? "row-reverse" : "row",
          alignItems: "center",
          gap: 4,
        }}
      >
        <Icon id="ultimate" size={14} color={aqua} />
        {[1, 2, 3, 4].map((j) => (
          <View
            key={j}
            style={{
              height: 5,
              width: 15,
              borderRadius: 1,
              backgroundColor: s.energy >= j ? aqua : line,
            }}
          />
        ))}
        <T size={12} color={muted}>
          {s.energy}/4
        </T>
      </View>
    </View>
  );
}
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
}: Screen & { replay?: Match; exit: () => void; studio: () => void }) {
  const {
    u,
    muted,
    ink,
    bg,
    line,
    panel,
    accent,
    gold,
    pink,
    aqua,
    reward,
    intent,
    rim,
    guard,
    attack,
    locked,
  } = useTheme();
  const { width, height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const m = replay ?? s.battle ?? fight(s);
  const reply = m.id !== 0 ? returnCode(m) : null;
  const { fast, reduced, lite } = s.settings;
  const { play, busy, shot, skip } = usePlayback(s.settings);
  const last = m.log[m.log.length - 1],
    result = last?.result;
  const [p, e] = busy
    ? m.log[(shot.round ?? m.log.length) - 1].before
    : (last?.after ?? start());
  const actors = [m.player, m.enemy.fighter] as const;
  const enemy = actors[1];
  const incoming = m.enemy.plan[m.log.length];
  function commit(move: Move) {
    const next = act(s, m, move);
    if (s === next) return;
    save(next);
    play(cues(next.battle!.log.slice(-1)));
  }
  const wide = useWide();
  const h = wide
    ? Math.max(
        315,
        Math.min(height - 252, (Math.min(width, 1280) - 480) * 0.78, 610),
      )
    : Math.max(
        208,
        Math.min(
          Math.min(490, width) * 0.89,
          height - top - bottom - (result && !busy ? 636 : 514),
        ),
      );
  const actor = shot ? actors[shot.actor] : null;
  return (
    <View
      style={
        wide
          ? {
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 26,
              gap: 26,
            }
          : undefined
      }
    >
      <View style={wide ? { flex: 1, minWidth: 0, gap: 12 } : undefined}>
        <View
          style={{ paddingHorizontal: 17, gap: wide ? 10 : 3, paddingTop: 4 }}
        >
          <View style={u.row}>
            <Label>
              {replay
                ? m.id === 0
                  ? "Unverified defense replay"
                  : "Local replay"
                : m.mode === "exhibition"
                  ? "Local exhibition"
                  : "Local defense"}
            </Label>
            <Pressable
              accessibilityLabel="Toggle double speed"
              accessibilityRole="button"
              hitSlop={8}
              onPress={() =>
                save({ ...s, settings: { ...s.settings, fast: !fast } })
              }
              style={u.row}
            >
              <Icon id="speed" size={16} color={fast ? accent : muted} />
              <T color={fast ? accent : muted}>{fast ? "2×" : "1×"}</T>
            </Pressable>
          </View>
          <View style={u.row}>
            <Meter name={m.player.name} s={p} />
            <View style={{ alignItems: "center", width: 64 }}>
              <Label>Round</Label>
              <T face="italic" size={25}>
                {shot?.round ?? Math.min(3, m.log.length + 1)}
                <T color={muted} size={16}>
                  {" "}
                  / 3
                </T>
              </T>
            </View>
            <Meter name={enemy.name} s={e} right />
          </View>
        </View>
        <View
          style={wide ? { borderRadius: 22, overflow: "hidden" } : undefined}
        >
          <Arena
            height={h}
            fighters={[m.player, enemy]}
            reduced={reduced}
            lite={lite}
            shot={shot}
            result={busy ? null : result}
          />
          <LinearGradient
            pointerEvents="none"
            colors={[bg, "transparent"]}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 44,
            }}
          />
          <LinearGradient
            pointerEvents="none"
            colors={["transparent", bg]}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: 31,
            }}
          />
        </View>
      </View>
      <View
        style={
          wide
            ? {
                width: Math.min(466, width * 0.419),
                gap: 21,
                paddingHorizontal: 6,
              }
            : { paddingHorizontal: 16, gap: 12, paddingBottom: 12 }
        }
      >
        {busy ? (
          <View style={[u.card, { alignItems: "center" }]}>
            <Label color={aqua}>
              {actor?.name} · {replay ? "Replay" : "In action"}
            </Label>
            <T face="italic" size={32}>
              {shot?.move === "ultimate"
                ? actor?.signature
                : shot && kit[shot.move].name}
            </T>
            {shot?.counter && <T color={gold}>Reversal · 2 damage returned</T>}
            <Button title="Skip" icon="speed" onPress={skip} />
          </View>
        ) : result ? (
          <>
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
            <View style={u.row}>
              <Button
                title={replay ? "Close replay" : "Rematch"}
                style={{ flex: 1 }}
                onPress={
                  replay
                    ? exit
                    : () =>
                        save({
                          ...s,
                          battle: fight(
                            s,
                            m.mode === "exhibition" ? undefined : m.enemy,
                          ),
                        })
                }
              />
              {!reduced && (
                <Button
                  title="Replay"
                  color={panel}
                  icon="play"
                  onPress={() => play(cues(m.log))}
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
            {!replay && m.mode === "local defense" && (
              <Button
                title="Return to exhibition"
                color={panel}
                onPress={() => save({ ...s, battle: null })}
              />
            )}
          </>
        ) : (
          <>
            {wide && (
              <View style={{ gap: 6 }}>
                <Label color={accent}>Round {m.log.length + 1} of 3</Label>
                <T face="italic" size={44}>
                  CHOOSE YOUR MOVE
                </T>
              </View>
            )}
            <View
              style={[
                u.row,
                {
                  padding: wide ? 18 : 12,
                  borderRadius: 14,
                  backgroundColor: intent,
                  borderColor: rim,
                  borderWidth: 1,
                },
              ]}
            >
              <Icon id={incoming} color={pink} size={26} />
              <View style={{ flex: 1 }}>
                <Label color={pink}>{enemy.name} intends</Label>
                <T face="title" size={20}>
                  {incoming === "ultimate"
                    ? enemy.signature
                    : kit[incoming].name}
                </T>
              </View>
              <T color={pink} face="title" size={21}>
                {kit[incoming].power} DMG
                {incoming === "skill" ? " · 4 guard" : ""}
              </T>
            </View>
            <View style={u.row}>
              <Label color={ink}>
                {wide ? "Abilities" : "Choose your move"}
              </Label>
              <T color={p.reversal ? gold : muted} size={13}>
                Reversal {p.reversal ? "ready" : "used"}
              </T>
            </View>
            <View style={[u.row, { alignItems: "stretch" }]}>
              {moves.map((move, i) => {
                const enabled = legal(p, move),
                  c = [accent, aqua, gold][i];
                return (
                  <Pressable
                    key={move}
                    accessibilityLabel={kit[move].name}
                    accessibilityRole="button"
                    disabled={!enabled}
                    onPress={() => commit(move)}
                    style={({ pressed }) => ({
                      flex: 1,
                      opacity: pressed ? 0.68 : 1,
                    })}
                  >
                    <LinearGradient
                      colors={
                        enabled ? [i ? guard : attack, panel] : [panel, locked]
                      }
                      style={{
                        flex: 1,
                        alignItems: "center",
                        gap: 4,
                        borderColor: enabled ? c : line,
                        borderRadius: 15,
                        borderWidth: 1.5,
                        paddingVertical: wide ? 21 : 11,
                      }}
                    >
                      <Icon
                        id={enabled ? move : "lock"}
                        color={enabled ? c : muted}
                        size={wide ? 39 : 30}
                      />
                      <T
                        face="title"
                        size={wide ? 21 : 18}
                        color={enabled ? ink : muted}
                      >
                        {kit[move].name}
                      </T>
                      <T size={13} color={enabled ? ink : muted}>
                        {["3 damage", "2 hit · 4 guard", "7 damage"][i]}
                      </T>
                      <T size={12} color={enabled ? c : muted}>
                        {!enabled && i === 1
                          ? "1 turn cooldown"
                          : i === 2
                            ? "4 energy"
                            : "+2 energy"}
                      </T>
                    </LinearGradient>
                  </Pressable>
                );
              })}
            </View>
            <T size={wide ? 17 : 14} color={muted}>
              {p.reversal
                ? "Fully block a hit to trigger Reversal and return 2 damage once."
                : "Reversal spent. Both fighters still attack together."}
            </T>
            {last && (
              <T color={ink}>
                Last round · You lost {last.before[0].hp - p.hp} HP,{" "}
                {enemy.name} lost {last.before[1].hp - e.hp} HP.
              </T>
            )}
            {p.energy === 4 && (
              <T color={gold}>Ultimate ready · {m.player.signature}</T>
            )}
          </>
        )}
      </View>
    </View>
  );
}
