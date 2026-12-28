import React, { useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { Arena } from "../arena/Arena";
import { usePlayback } from "../arena/playback";
import { rival } from "../characters/catalog";
import { lessons, Lesson, power, finishIntro } from "../game/lesson";
import { Button, Label, T, useTheme } from "./ui";
import type { Screen } from "./Battle";
import { Bounce, useFeedback } from "./feedback";

export function Welcome({
  s,
  save,
  leave,
  catalog,
  practice = false,
}: Screen & { leave: () => void; catalog: () => void; practice?: boolean }) {
  const { bg, u, muted, panel, accent, light, pink } = useTheme();
  const { width, height } = useWindowDimensions();
  const { sound } = useFeedback();
  const { busy, play, shot, skip } = usePlayback(s.settings);
  const [step, go] = useState(practice || s.intro === "rematch" ? 5 : 0);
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
  return (
    <ScrollView
      style={{ backgroundColor: bg }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View style={{ width: "100%", maxWidth: 760 }}>
        <View style={[u.row, { paddingHorizontal: 15, paddingVertical: 6 }]}>
          <T face="italic" size={26}>
            FLEX
            <T face="italic" color={accent} size={26}>
              WARS
            </T>
          </T>
          <Button
            title={
              practice
                ? "Back to Train"
                : replay
                  ? "Exit tutorial"
                  : "Skip tutorial"
            }
            color={panel}
            onPress={() => {
              if (!practice && !replay && step >= 5) {
                save({ ...s, intro: false });
                catalog();
              } else leave();
            }}
          />
        </View>
        <View
          style={{ overflow: "hidden", borderRadius: width > 760 ? 30 : 0 }}
        >
          <Arena
            fighters={[s.fighter, rival]}
            light={light}
            lite={s.settings.lite}
            height={Math.min(394, width * 0.78, height * 0.38)}
            shot={shot}
            result={won ? "Victory" : null}
            reduced={s.settings.reduced}
          />
          <View
            style={[
              u.row,
              { position: "absolute", top: 10, left: 14, right: 14 },
            ]}
          >
            {[
              s.fighter.name + " · " + hit + " power",
              "Vesper · " + rem + " HP",
            ].map((txt) => (
              <T
                key={txt}
                style={{
                  backgroundColor: panel,
                  paddingHorizontal: 13,
                  paddingVertical: 7,
                  borderRadius: 24,
                }}
              >
                {txt}
              </T>
            ))}
          </View>
        </View>
        <View
          style={[u.pad, { alignSelf: "center", maxWidth: 494, width: "100%" }]}
        >
          <View style={u.row}>
            <Label color={accent}>
              {practice
                ? "Power practice"
                : step === 0
                  ? "1 / 4   First strike"
                  : step < 5
                    ? "2 / 4   Training"
                    : step === 5
                      ? "3 / 4   Rematch"
                      : "4 / 4   Make it yours"}
            </Label>
            <T color={muted}>{xp} XP</T>
          </View>
          <Bounce key={step + String(busy)}>
            <View style={{ gap: 12 }}>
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
                    Pick three quick questions. Each answer adds 10 XP and one
                    point of power against practice bots.
                  </T>
                  {(Object.keys(lessons) as Lesson[]).map((k) => (
                    <Button
                      title={k}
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
                        if (!replay && step === 4) save(finishIntro(s, lesson));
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
          </Bounce>
        </View>
      </View>
    </ScrollView>
  );
}
