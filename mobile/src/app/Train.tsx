import { Pressable } from "./feedback";
import { useWide } from "./browser";
import React, { useState, useEffect } from "react";
import { Portrait } from "./Catalog";
import Svg, { Path, Circle } from "react-native-svg";
import { Platform, View } from "react-native";

import {
  activeDailyStreak,
  localDay,
  nextTask,
  submit,
  train,
} from "../data/profile";
import { Screen } from "./Battle";
import { Button, Heading, Icon, Label, mint, T, useTheme } from "./ui";
export function Train({
  s,
  save,
  practice,
}: Screen & { practice: () => void }) {
  const {
    u,
    aqua,
    bg,
    gold,
    accent,
    line,
    muted,
    panel,
    pink,
    ink,
    reward,
    training,
  } = useTheme();
  const wide = useWide();
  const web = Platform.OS === "web";
  const t = s.train;
  const [now, tick] = useState(Date.now);
  const activeDays = activeDailyStreak(s.streak, now);
  const bestDays = s.streak?.bestDays ?? 0;
  const answers = s.streak?.answers ?? 0;
  const bestAnswers = s.streak?.bestAnswers ?? 0;
  const today = localDay(now);
  const claimedToday = s.streak?.bonusDay === today;
  const nextDays = s.streak?.lastDay === today ? activeDays : activeDays + 1;
  const bonusStatus = claimedToday
    ? "Today's +" + (activeDays >= 7 ? 20 : 10) + " bonus claimed"
    : nextDays >= 7
      ? "Day 7+ earns +20 bonus Points/day"
      : "Day 2+ earns +10 bonus Points/day";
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
        style={[
          u.pad,
          wide && { width: 680, alignSelf: "center", gap: web ? 14 : 20 },
        ]}
      >
        {web ? (
          <View
            style={{
              backgroundColor: training,
              overflow: "hidden",
              borderRadius: 28,
              minHeight: 132,
              justifyContent: "center",
              paddingHorizontal: 20,
            }}
          >
            <View
              pointerEvents="none"
              style={{ position: "absolute", right: 0, bottom: 0 }}
            >
              <Svg width={260} height={132} viewBox="0 0 260 132">
                <Circle cx="194" cy="72" r="57" fill={mint} opacity={0.24} />
                <Circle
                  cx="194"
                  cy="72"
                  r="49"
                  fill="none"
                  stroke={mint}
                  strokeWidth="1"
                  opacity={0.6}
                />
                <Path
                  fill={mint}
                  opacity={0.35}
                  d="M10 132Q69 88 116 103T260 72V132Z"
                />
                <Path fill={mint} d="M60 132Q145 88 194 110T260 94V132Z" />
                <Path
                  fill="#fff"
                  d="M143 27l3 8 7 3-7 3-3 8-3-8-7-3 7-3Z M233 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"
                />
              </Svg>
              <View
                style={{
                  position: "absolute",
                  bottom: 25,
                  right: 24,
                  transform: [{ scale: 1.12 }, { rotate: "7deg" }],
                }}
              >
                <Portrait
                  index={s.fighter.outfit?.Head ?? 0}
                  plain={s.fighter.outfit?.Head === undefined}
                  coat={s.fighter.coat}
                />
              </View>
            </View>
            <View style={{ marginRight: 92, gap: 3 }}>
              <Label color={accent}>Level {s.level}</Label>
              <T face="title" size={wide ? 37 : 27}>
                Training
              </T>
              <T color={ink}>{s.lifetime} lifetime Points</T>
            </View>
          </View>
        ) : (
          <>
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
          </>
        )}
        <View
          style={{
            backgroundColor: panel,
            borderColor: line,
            borderWidth: 1,
            borderRadius: 18,
            paddingHorizontal: wide ? 16 : 14,
            paddingVertical: wide ? 14 : 13,
            flexDirection: wide ? "row" : "column",
            alignItems: wide ? "center" : "stretch",
            justifyContent: "space-between",
            gap: wide ? 14 : 12,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              flex: wide ? 1 : undefined,
            }}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                backgroundColor: activeDays > 0 ? reward : bg,
                borderColor: line,
                borderWidth: activeDays > 0 ? 0 : 1,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon
                id="flame"
                size={22}
                color={activeDays > 0 ? gold : muted}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "baseline",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <T face="title" size={21}>
                  {activeDays > 0
                    ? activeDays + "-day streak"
                    : "Start your streak today"}
                </T>
                <T color={muted} size={13}>
                  {bestDays > 0
                    ? "Best " + bestDays + "d"
                    : "Complete 1 set to start"}
                </T>
              </View>
              <T color={activeDays > 0 ? gold : muted} size={13}>
                {bonusStatus}
              </T>
            </View>
          </View>
          <View
            style={
              wide
                ? { width: 1, alignSelf: "stretch", backgroundColor: line }
                : { height: 1, backgroundColor: line }
            }
          />
          <View
            style={
              wide ? { alignItems: "flex-end", gap: 2 } : [u.row, { gap: 8 }]
            }
          >
            <Label>Answer streak</Label>
            <View
              style={{
                flexDirection: "row",
                alignItems: "baseline",
                gap: 6,
              }}
            >
              <T face="title" size={20} color={answers > 0 ? accent : ink}>
                {answers} in a row
              </T>
              <T color={muted} size={13}>
                · Best {bestAnswers}
              </T>
            </View>
          </View>
        </View>
        <T color={muted}>
          {web
            ? "3 tasks · 10 Points per correct answer"
            : "Three tasks per set. Earn 10 Points per correct answer."}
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
                  save(train(s, mode, Date.now(), web));
                }}
              >
                <View
                  style={{
                    height: 54,
                    width: 54,
                    borderRadius: 27,
                    backgroundColor: web ? training : color,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Icon
                    id={
                      i === 0
                        ? "ultimate"
                        : i === 1
                          ? "tiles"
                          : web
                            ? "cards"
                            : "Train"
                    }
                    size={28}
                    color={web ? accent : bg}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View
                    style={[
                      u.row,
                      { justifyContent: "flex-start", flexWrap: "wrap" },
                    ]}
                  >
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
                <Icon id="next" color={web ? accent : color} />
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
            <T color={gold}>
              +{r.points} Points{r.bonus ? " (+" + r.bonus + " bonus)" : ""}
            </T>
          </View>
        ))}
      </View>
    );
  const item = t.items[t.index],
    done = t.pick !== null,
    correct = t.pick === item.answer,
    setBonus = t.index === 2 && done ? (s.receipts[0]?.bonus ?? 0) : 0;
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
      <View style={[u.row, { flexWrap: "wrap" }]}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <Label color={accent}>
            {t.score} correct{" "}
            {t.index === 2 && done ? "" : "· " + t.score * 10 + " pts pending"}
          </Label>
          {answers >= 2 && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 14,
                backgroundColor: training,
              }}
            >
              <Icon id="flame" size={14} color={accent} />
              <T face="title" size={13} color={accent}>
                {answers} in a row
              </T>
            </View>
          )}
        </View>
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
                  onPress={() => {
                    const clock = Date.now();
                    tick(clock);
                    save(submit(s, j, clock));
                  }}
                  style={[
                    u.button,
                    {
                      backgroundColor: color,
                      width:
                        t.mode === "Chill" ? (web ? "30%" : "31%") : "100%",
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
                  <T color={gold}>
                    Set complete · +{10 * t.score} Points
                    {setBonus > 0 ? " (+" + setBonus + " streak bonus)" : ""}
                  </T>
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
