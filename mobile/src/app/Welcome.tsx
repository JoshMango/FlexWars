import React, { useState } from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Arena } from "../arena/Arena";
import { usePlayback } from "../arena/playback";
import { rival } from "../characters/catalog";
import { lessons, Lesson, power, finishIntro } from "../game/lesson";
import { Icon, Button, Label, T, useTheme } from "./ui";
import type { Screen } from "./Battle";
import { Pressable, useFeedback } from "./feedback";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Arrival, Title } from "./Title";
import { useArrivalSound } from "./useArrivalSound";

export function Welcome({
  s,
  save,
  leave,
  catalog,
  practice = false,
}: Screen & { leave: () => void; catalog: () => void; practice?: boolean }) {
  const { bg, u, ink, muted, panel, accent, light, pink } = useTheme();
  const { width, height } = useWindowDimensions();
  const { sound } = useFeedback();
  const { busy, play, shot, skip } = usePlayback(s.settings);
  const [step, go] = useState(practice ? 5 : -1);
  const [entrance, spin] = useState(0);
  const [panelHeight, measure] = useState(220);
  const [bounds, resize] = useState({ width, height });
  const insets = useSafeAreaInsets();
  const w = bounds.width,
    h = bounds.height;
  const wide = w >= 600 && w > h * 1.15;
  const short = h < 635;
  const title = step === -1;
  const screen = busy ? (step === 1 ? 0 : 5) : step;
  useArrivalSound(
    screen === -1 ? -1 - entrance : screen,
    s.settings.mute,
    practice,
  );
  const side = Math.min(w * 0.46, 452);
  const sceneW = wide ? w - side - 48 : w;
  const bar = 54 + insets.top;
  const available = wide
    ? h - bar - insets.bottom
    : h - bar - panelHeight - insets.bottom - 28;
  const logoW = Math.min(616, w * 0.92, h * 1.02);
  const horizontalTitle = wide && short;
  const view = title
    ? {
        step: screen,
        entrance,
        x: horizontalTitle ? w * 0.27 : w * 0.5,
        y: horizontalTitle ? h * 0.51 : h * 0.5 + insets.top * 0.18,
        w: horizontalTitle ? w * 0.47 : w * 0.93,
        h: horizontalTitle ? h * 0.7 : h * (h < 710 ? 0.385 : 0.445),
      }
    : {
        step: screen,
        entrance,
        x: sceneW / 2,
        y: bar + available * 0.5,
        w: sceneW * 0.975,
        h: Math.max(100, available * 0.96),
      };
  const [lesson, choose] = useState<Lesson>("Trivia");
  const [hint, help] = useState(false);
  const replay = !practice && !s.intro;
  const q = lessons[lesson][step - 2],
    earned = Math.max(0, Math.min(3, step - 2)) * 10;
  const xp = practice ? s.xp : earned,
    hit = power(xp),
    hp = practice ? 12 : 6;
  const won = step === 6 && hit >= hp && !busy;
  const rem =
    busy || step === 0 || step === 5
      ? hp
      : Math.max(0, hp - (step === 6 ? hit : 3));
  const strike = () => {
    play([
      { move: "basic", actor: 0 },
      { move: "basic", actor: 1 },
    ]);
    go(step === 0 ? 1 : 6);
  };

  const label = practice ? "Back to Train" : "Skip tutorial";
  const silent = s.settings.mute;
  const progress = step < 1 ? 0 : step < 5 ? 1 : step === 5 ? 2 : 3;
  const choice = step > 0 && step < 5;
  return (
    <View
      style={{ flex: 1, backgroundColor: bg, overflow: "hidden" }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        resize({ width, height });
      }}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Arena
          fighters={[s.fighter, rival]}
          light={light}
          lite={s.settings.lite}
          height={h}
          shot={shot}
          tour={view}
          reduced={s.settings.reduced}
        />
      </View>
      {title ? (
        <>
          {!s.settings.reduced && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Replay entrance"
              onPress={() => spin((n) => n + 1)}
              style={{
                position: "absolute",
                top: bar,
                bottom: h * 0.24,
                left: 0,
                width: horizontalTitle ? w * 0.5 : w,
              }}
            />
          )}
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              alignItems: "center",
              top: horizontalTitle
                ? h * 0.2
                : Math.max(bar, h * 0.18 - logoW * 0.13),
              left: horizontalTitle ? w * 0.5 : 0,
              right: 0,
            }}
          >
            <Title key={entrance} size={horizontalTitle ? w * 0.46 : logoW} />
          </View>
          <View
            style={{
              position: "absolute",
              alignItems: "center",
              left: horizontalTitle ? w * 0.5 : 0,
              right: 0,
              bottom: horizontalTitle
                ? h * 0.11
                : Math.max(insets.bottom + 12, h * (h < 710 ? 0.045 : 0.074)),
            }}
          >
            <Arrival y={48} delay={220}>
              <T
                face="title"
                size={short ? 21 : Math.min(30, Math.round(w * 0.074))}
                color={horizontalTitle && light ? "#103f65" : ink}
                style={{ textAlign: "center", marginBottom: short ? 9 : 19 }}
              >
                {s.intro === "rematch"
                  ? "Ready for the rematch?"
                  : "Intelligence is the ultimate flex."}
              </T>
            </Arrival>
            <Arrival y={90} delay={340}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  s.intro === "rematch" ? "Resume tutorial" : "Start tutorial"
                }
                onPress={() => go(s.intro === "rematch" ? 5 : 0)}
                style={{
                  borderRadius: 38,
                  backgroundColor: "#074767",
                  paddingBottom: 6,
                  shadowColor: "#124663",
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.2,
                  shadowRadius: 10,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    width: Math.min(295, horizontalTitle ? w * 0.41 : w * 0.74),
                    gap: 12,
                    borderRadius: 36,
                    backgroundColor: "#007767",
                    minHeight: short ? 50 : 63,
                    borderWidth: 3,
                    borderColor: "#fff",
                  }}
                >
                  <T face="title" color="#fff" size={24}>
                    {s.intro === "rematch"
                      ? "Resume tutorial"
                      : "Start tutorial"}
                  </T>
                  <Icon id="next" size={25} color="#b9ffda" />
                </View>
              </Pressable>
            </Arrival>
          </View>
        </>
      ) : (
        <>
          <View
            style={{
              position: "absolute",
              bottom: wide ? insets.bottom + 12 : insets.bottom + 10,
              top: wide ? bar + 4 : undefined,
              left: wide ? undefined : 12,
              right: wide ? 24 : 12,
              width: wide ? side : undefined,
              alignItems: "center",
              justifyContent: "center",
              maxHeight: wide ? undefined : h * 0.56,
            }}
          >
            <ScrollView
              key={screen}
              style={{
                width: "100%",
                flexGrow: 0,
                borderWidth: 2,
                borderColor: panel,
                maxWidth: 492,
                borderRadius: 30,
                backgroundColor: bg,
              }}
              onLayout={(e) => measure(e.nativeEvent.layout.height)}
              contentContainerStyle={{ padding: short ? 14 : 20, gap: 12 }}
              showsVerticalScrollIndicator={false}
            >
              <View style={u.row}>
                <Label color={accent}>
                  {practice
                    ? "Power practice"
                    : ["First strike", "Training", "Rematch", "Make it yours"][
                        progress
                      ]}
                </Label>
                {!practice && (
                  <View style={{ flexDirection: "row", gap: 4 }}>
                    {[0, 1, 2, 3].map((i) => (
                      <View
                        key={i}
                        style={{
                          width: i === progress ? 22 : 8,
                          height: 8,
                          borderRadius: 8,
                          backgroundColor:
                            i <= progress ? accent : muted + "44",
                        }}
                      />
                    ))}
                  </View>
                )}
                <Arrival key={xp} y={-26}>
                  <T color={xp ? accent : muted}>{xp} XP</T>
                </Arrival>
              </View>
              <Arrival
                key={step + String(busy)}
                x={choice ? (step % 2 ? 170 : -170) : 0}
                y={choice ? 0 : step === 5 ? -98 : 95}
              >
                <View style={{ gap: short ? 8 : 12 }}>
                  {busy ? (
                    <>
                      <T face="title" size={30}>
                        {shot.actor
                          ? "Vesper counters!"
                          : s.fighter.name + " attacks!"}
                      </T>
                      <Button title="Skip" onPress={skip} />
                    </>
                  ) : step === 0 ? (
                    <>
                      <T face="title" size={34}>
                        Meet your rival
                      </T>
                      <T>
                        {replay
                          ? "Tutorial replay · Try the moves without changing your progress."
                          : "One quick round. Try a punch and see how much HP Vesper loses."}
                      </T>
                      <Button
                        title="Basic Attack · 3 damage"
                        icon="basic"
                        onPress={strike}
                      />
                    </>
                  ) : step === 1 ? (
                    <>
                      <T face="title" size={29}>
                        3 damage. Let’s double it!
                      </T>
                      <T>
                        Pick a topic. Each correct answer adds 10 XP and one
                        point of practice power.
                      </T>
                      {(Object.keys(lessons) as Lesson[]).map((k) => (
                        <Button
                          title={k}
                          icon={
                            k === "Trivia"
                              ? "Train"
                              : k === "Math"
                                ? "tiles"
                                : "Create"
                          }
                          key={k}
                          color={k === "Trivia" ? accent : panel}
                          onPress={() => {
                            choose(k);
                            go(2);
                          }}
                        />
                      ))}
                    </>
                  ) : q ? (
                    <>
                      <Label>
                        {lesson} · {step - 1} of 3
                      </Label>
                      <T face="title" size={28}>
                        {q[0]}
                      </T>
                      <T color={hint ? pink : muted}>
                        {hint ? "Try again. " : "Hint · "}
                        {q[3]}
                      </T>
                      {(step === 3 ? [2, 1] : [1, 2]).map((i) => (
                        <Button
                          key={i}
                          title={q[i]}
                          color={hint && i === 1 ? accent : panel}
                          onPress={() => {
                            if (i === 2) {
                              help(true);
                              sound("miss");
                              return;
                            }
                            if (!replay && step === 4)
                              save(finishIntro(s, lesson));
                            else sound("reward");
                            help(false);
                            go(step + 1);
                          }}
                        />
                      ))}
                    </>
                  ) : step === 5 ? (
                    <>
                      <T face="title" size={30}>
                        {practice ? "Test your power" : "3 → 6 damage"}
                      </T>
                      <T>
                        {practice
                          ? "Every 10 XP adds 1 damage, up to 12."
                          : replay
                            ? "Three correct answers double your practice damage. Try the same attack again."
                            : "You earned 30 XP and 15 gold. Try that same attack again!"}{" "}
                        Exhibition and friend battles stay equal.
                      </T>
                      <Button
                        title={"Basic Attack · " + hit + " damage"}
                        icon="basic"
                        onPress={strike}
                      />
                    </>
                  ) : (
                    <>
                      <T face="title" size={30}>
                        {won ? "Knockout!" : hit + " damage"}
                      </T>
                      <T>
                        {practice
                          ? "You landed " + hit + " damage in one round."
                          : "Twice the punch! Pick a body and mix pieces from eight collections."}
                      </T>
                      <Button
                        title={practice ? "Try again" : "Explore catalog"}
                        onPress={() => {
                          if (practice) go(5);
                          else {
                            if (!replay) save({ ...s, intro: false });
                            catalog();
                          }
                        }}
                      />
                    </>
                  )}
                </View>
              </Arrival>
            </ScrollView>
          </View>
        </>
      )}
      <View
        style={[
          u.row,
          { position: "absolute", top: insets.top + 7, left: 12, right: 12 },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={silent ? "Enable sound" : "Mute sound"}
          onPress={() =>
            save({ ...s, settings: { ...s.settings, mute: !silent } })
          }
          style={[u.action, { borderRadius: 24, backgroundColor: panel }]}
        >
          <Icon id={silent ? "muted" : "audio"} />
        </Pressable>
        {!title && (
          <View style={{ flex: 1, alignItems: "center" }}>
            <View
              style={{
                backgroundColor: panel,
                borderRadius: 24,
                paddingHorizontal: 11,
                paddingVertical: 8,
              }}
            >
              <T numberOfLines={1} color={accent} size={w < 390 ? 13 : 15}>
                {choice && !busy
                  ? hit + " power  ·  " + (step - 1) + " / 3"
                  : hit + " power  ·  " + rem + " HP"}
              </T>
            </View>
          </View>
        )}
        <Button
          title={label}
          color={panel}
          style={{ minHeight: 44 }}
          onPress={leave}
        />
      </View>
    </View>
  );
}
