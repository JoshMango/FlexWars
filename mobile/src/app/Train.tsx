import { Pressable } from "./feedback";
import { useWide } from "./browser";
import React, { useState, useEffect } from "react";
import { View } from "react-native";

import { nextTask, submit, train } from "../data/profile";
import { Screen } from "./Battle";
import { Button, Heading, Icon, Label, T, useTheme } from "./ui";
export function Train({
  s,
  save,
  practice,
}: Screen & { practice: () => void }) {
  const { u, aqua, bg, gold, accent, line, muted, panel, pink, ink } =
    useTheme();
  const wide = useWide();
  const t = s.train;
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!t || t.deadline === null || t.pick !== null) return;
    const id = setInterval(() => {
      const clock = Date.now();
      tick(clock);
      if (clock >= t.deadline!) save(submit(s, -1, clock));
    }, 180);
    return () => clearInterval(id);
  }, [s, t, save]);
  if (!t)
    return (
      <View
        style={[u.pad, wide && { width: 680, alignSelf: "center", gap: 20 }]}
      >
        <Heading
          title="TRAINING"
          kicker={
            "Level " + s.level + "   /   " + s.lifetime + " lifetime Points"
          }
        />
        <View style={{ backgroundColor: line, height: 6, borderRadius: 5 }}>
          <View
            style={{
              borderRadius: 5,
              height: 6,
              backgroundColor: accent,
              width: (Math.min(100, (s.points / (30 * s.level)) * 100) +
                "%") as `${number}%`,
            }}
          />
        </View>
        <T color={muted}>
          Three tasks per set. Earn 10 Points per correct answer.
        </T>
        <View
          style={{
            backgroundColor: panel,
            borderRadius: 24,
            paddingHorizontal: 16,
          }}
        >
          {(["Quick", "Chill", "Memory"] as const).map((mode, i) => {
            const color = [accent, aqua, pink][i];
            return (
              <Pressable
                key={mode}
                style={({ pressed }) => [
                  u.row,
                  {
                    gap: 14,
                    paddingVertical: wide ? 24 : 18,
                    opacity: pressed ? 0.65 : 1,
                    borderTopColor: line,
                    borderTopWidth: i ? 1 : 0,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={mode}
                onPress={() => {
                  tick(Date.now());
                  save(train(s, mode, Date.now()));
                }}
              >
                <View
                  style={{
                    height: 54,
                    width: 54,
                    borderRadius: 27,
                    backgroundColor: color,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Icon
                    id={i === 0 ? "ultimate" : i === 1 ? "tiles" : "Train"}
                    size={28}
                    color={bg}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={[u.row, { justifyContent: "flex-start" }]}>
                    <T face="title" size={24}>
                      {mode}
                    </T>
                    <T color={muted} size={13}>
                      {i ? "Untimed" : "20 s per task"}
                    </T>
                  </View>
                  <T color={muted}>
                    {
                      [
                        "Trivia, math and patterns",
                        "Spot the odd tile",
                        "Recall a growing code",
                      ][i]
                    }
                  </T>
                </View>
                <Icon id="next" color={color} />
              </Pressable>
            );
          })}
        </View>
        <Button title="Power practice" icon="Battle" onPress={practice} />
        {s.receipts.length > 0 && (
          <Label>Set history · {s.receipts.length}</Label>
        )}
        {s.receipts.slice(0, 5).map((r) => (
          <View key={r.id} style={u.row}>
            <T>
              {r.mode} {r.score}/3
            </T>
            <T color={gold}>+{r.points} Points</T>
          </View>
        ))}
      </View>
    );
  const item = t.items[t.index],
    done = t.pick !== null,
    correct = t.pick === item.answer;
  const seconds = Math.max(
    0,
    Math.min(20, Math.ceil(((t.deadline ?? 0) - now) / 1000)),
  );
  return (
    <View style={[u.pad, wide && { width: 620, alignSelf: "center", gap: 22 }]}>
      <Heading
        title={item.topic.toUpperCase()}
        kicker={t.mode + "   /   Task " + (t.index + 1) + " of 3"}
      />
      <View style={u.row}>
        <Label color={accent}>
          {t.score} correct{" "}
          {t.index === 2 && done ? "" : "· " + t.score * 10 + " pts pending"}
        </Label>
        <Label color={seconds < 6 && t.deadline ? pink : muted}>
          {done ? "Answer locked" : t.deadline ? seconds + " s" : "Untimed"}
        </Label>
      </View>
      <T size={26} face="title">
        {t.show ? "Remember this code" : item.prompt}
      </T>
      {t.show ? (
        <>
          <T
            face="italic"
            size={64}
            style={{ letterSpacing: 8, alignSelf: "center" }}
            color={pink}
          >
            {item.flash}
          </T>
          <Button
            title="Hide code"
            onPress={() => save({ ...s, train: { ...t, show: false } })}
          />
        </>
      ) : (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {item.options.map((value, j) => {
              const color =
                done && j === item.answer
                  ? accent
                  : t.pick === j
                    ? pink
                    : panel;
              return (
                <Pressable
                  key={j}
                  accessibilityLabel={
                    t.mode === "Chill" ? "Tile " + (j + 1) : value
                  }
                  accessibilityRole="button"
                  disabled={done}
                  onPress={() => save(submit(s, j, Date.now()))}
                  style={[
                    u.button,
                    {
                      backgroundColor: color,
                      width: t.mode === "Chill" ? "31%" : "100%",
                      minHeight: 60,
                    },
                  ]}
                >
                  <T
                    style={
                      t.mode === "Chill" ? { fontFamily: undefined } : undefined
                    }
                    color={color === panel ? ink : bg}
                    size={t.mode === "Chill" ? 30 : 19}
                  >
                    {value}
                  </T>
                </Pressable>
              );
            })}
          </View>
          {done && (
            <>
              <View style={u.card}>
                <Label color={correct ? accent : pink}>
                  {correct
                    ? "Correct"
                    : t.pick === -1
                      ? "Time’s up"
                      : "Try again next set"}
                </Label>
                <T>{item.why}</T>
                {t.index === 2 && (
                  <T color={gold}>Set complete · +{10 * t.score} Points</T>
                )}
              </View>
              <Button
                title={t.index === 2 ? "Finish set" : "Next task"}
                icon="next"
                onPress={() => {
                  tick(Date.now());
                  save(nextTask(s, Date.now()));
                }}
              />
            </>
          )}
        </>
      )}
    </View>
  );
}
