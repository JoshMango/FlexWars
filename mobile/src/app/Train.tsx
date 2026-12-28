import { useWide } from "./browser";
import React, { useState, useEffect } from "react";
import { Pressable, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { nextTask, submit, train } from "../data/profile";
import { Screen } from "./Battle";
import { Button, Heading, Icon, Label, T, useTheme } from "./ui";
export function Train({ s, save }: Screen) {
  const { u, aqua, bg, gold, accent, line, muted, panel, pink, ink, training } =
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
      <View style={[u.pad, wide && { marginHorizontal: 40, gap: 20 }]}>
        <Heading
          title="TRAINING"
          kicker={
            "Level " + (1 + Math.floor(s.xp / 100)) + "   /   " + s.xp + " XP"
          }
        />
        <View style={{ backgroundColor: line, height: 6, borderRadius: 5 }}>
          <View
            style={{
              borderRadius: 5,
              height: 6,
              backgroundColor: accent,
              width: ((s.xp % 100) + "%") as `${number}%`,
            }}
          />
        </View>
        <T color={muted}>
          Three tasks per set. Each correct answer earns 10 XP and 5 gold when
          you finish.
        </T>
        <View
          style={{
            flexDirection: wide ? "row" : "column",
            gap: wide ? 22 : 14,
          }}
        >
          {(["Quick", "Chill", "Memory"] as const).map((mode, i) => {
            const color = [accent, aqua, pink][i];
            return (
              <Pressable
                key={mode}
                style={wide ? { flex: 1 } : undefined}
                accessibilityRole="button"
                accessibilityLabel={mode}
                onPress={() => {
                  tick(Date.now());
                  save(train(s, mode, Date.now()));
                }}
              >
                <LinearGradient
                  colors={[training, panel]}
                  start={{ x: 1, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={[
                    u.card,
                    { overflow: "hidden" },
                    wide && {
                      minHeight: 210,
                      padding: 21,
                      justifyContent: "center",
                      gap: 20,
                    },
                  ]}
                >
                  <View
                    style={{
                      position: "absolute",
                      right: -7,
                      top: -20,
                      opacity: 0.125,
                      transform: [{ rotate: "-13deg" }],
                    }}
                  >
                    <Icon
                      id={(["ultimate", "skill", "Train"] as const)[i]}
                      color={color}
                      size={141}
                    />
                  </View>
                  <Label color={color}>
                    {i ? "Untimed" : "20 seconds per task"}
                  </Label>
                  <View style={u.row}>
                    <T face="italic" size={31}>
                      {mode.toUpperCase()}
                    </T>
                    <Icon id="next" color={color} />
                  </View>
                  <T>
                    {
                      [
                        "Trivia, math and number patterns",
                        "Find the odd tile at your own pace",
                        "Memorize a growing code",
                      ][i]
                    }
                  </T>
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>
        <Label>Set history · {s.receipts.length}</Label>
        {s.receipts.slice(0, 5).map((r) => (
          <View key={r.id} style={u.row}>
            <T>
              {r.mode} {r.score}/3
            </T>
            <T color={gold}>
              +{r.xp} XP +{r.gold} gold
            </T>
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
        <Label color={accent}>{t.score} correct</Label>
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
                  <T color={gold}>
                    Set complete · +{10 * t.score} XP +{5 * t.score} gold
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
