import React, { useState, useEffect, useRef } from "react";
import { View, useWindowDimensions } from "react-native";
import { Arena } from "../arena/Arena";
import { usePlayback } from "../arena/playback";
import { rival } from "../characters/catalog";
import type { Save } from "../data/profile";
import {
  duration,
  resolveClash,
  startClash,
  type Buzz,
} from "../game/triviaClash";
import { tasks } from "../training/sets";
import { Button, T, Label, mint, useTheme } from "./ui";
import { Pressable } from "./feedback";

function elapsedMs(since: number) {
  return Math.max(0, Math.round(performance.now() - since));
}
const botTimes = [5700, 4700, 5200, 4200, 3700];
function roundAt(seed: number, index: number) {
  const question = tasks("Quick", seed + index)[index % 3];
  const bot = {
    ms: botTimes[index],
    option: index === 2 ? (question.answer + 1) % 3 : question.answer,
  };
  return { question, bot };
}
export function TriviaClash({ s }: { s: Save }) {
  const { u, accent, panel, light, bg, muted, ink, line, pink } = useTheme();
  const { height, width } = useWindowDimensions();
  const landscape = height < 550 && width >= 640;
  const narrow = width < 430;
  const [match, set] = useState(startClash),
    [seed, deal] = useState(0);
  const [started, start] = useState<number | null>(null),
    [elapsed, tick] = useState(0);
  const [locked, lock] = useState<Buzz | null>(null);
  const done = useRef(false);
  const { shot, busy, play, skip } = usePlayback(s.settings);
  const active = started !== null;
  const last = match.log.at(-1);
  const index = Math.min(4, match.log.length);
  const { bot, question } = React.useMemo(
    () => roundAt(seed, index),
    [index, seed],
  );
  const run = () => {
    if (match.result || !last) {
      deal(Math.floor(Math.random() * 48));
      set(startClash());
    }
    done.current = false;
    tick(0);
    lock(null);
    start(performance.now());
  };
  function finish(answer: Buzz | null, ms: number) {
    if (done.current) return;
    done.current = true;
    const next = resolveClash(match, question, [
      answer,
      ms >= bot.ms ? bot : null,
    ]);
    const winner = next.log.at(-1)!.strike;
    if (winner !== null)
      play([{ actor: winner, move: next.result ? "ultimate" : "basic" }]);
    set(next);
    start(null);
  }
  const updateClock = React.useEffectEvent(() => {
    if (started === null) return;
    const ms = elapsedMs(started);
    tick(ms);
    if (
      ms >= duration ||
      (ms >= bot.ms && (locked || bot.option === question.answer))
    )
      finish(locked, ms);
  });
  useEffect(() => {
    if (started === null) return;
    const id = setInterval(() => updateClock(), 100);
    return () => clearInterval(id);
  }, [started]);
  const buzz = (option: number) => {
    if (locked || started === null || done.current) return;
    const ms = elapsedMs(started);
    if (ms >= duration || (ms > bot.ms && bot.option === question.answer)) {
      finish(null, ms);
      return;
    }
    const answer = { ms, option };
    if (option === question.answer || ms >= bot.ms) finish(answer, ms);
    else lock(answer);
  };
  const available = height - (width < 700 ? 105 : 70);
  const sceneHeight = landscape
    ? available
    : Math.max(88, Math.min(438, available * 0.42, available - 300));
  const winner = last?.strike;
  const seconds = (ms: number) => (ms / 1000).toFixed(1) + " s";
  const arena = (
    <View
      style={{
        height: sceneHeight,
        flex: landscape ? 1 : undefined,
        overflow: "hidden",
      }}
    >
      <Arena
        height={sceneHeight}
        light={light}
        fighters={[s.fighter, rival]}
        reduced={s.settings.reduced}
        lite={s.settings.lite}
        shot={shot}
        result={active || busy ? null : match.result}
      />
      <View
        style={[u.row, { position: "absolute", left: 10, right: 10, top: 10 }]}
      >
        {[s.fighter.name, "Vesper"].map((name, i) => (
          <View
            key={i}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 7,
              backgroundColor: panel,
              borderRadius: 16,
              alignItems: "center",
              maxWidth: "45%",
              gap: 4,
            }}
          >
            <T face="title" numberOfLines={1} size={18}>
              {name}
            </T>
            <View
              accessible
              accessibilityLabel={(i ? "Bot" : "Player") + " HP " + match.hp[i]}
              style={[u.row, { gap: 3 }]}
            >
              {[0, 1, 2].map((h) => (
                <View
                  key={h}
                  style={{
                    width: 17,
                    height: 5,
                    borderRadius: 4,
                    backgroundColor: h < match.hp[i] ? (i ? pink : mint) : line,
                  }}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: bg,
        flexDirection: landscape ? "row" : "column",
      }}
    >
      {arena}
      <View
        style={{
          flex: 1,
          padding: narrow ? 12 : 18,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{ width: "100%", maxWidth: 580, gap: height < 720 ? 7 : 12 }}
        >
          {active ? (
            <>
              <View style={u.row}>
                <Label color={accent}>Round {index + 1} / 5</Label>
                <T color={muted}>{seconds(Math.max(0, duration - elapsed))}</T>
              </View>
              <View
                style={{ height: 5, backgroundColor: line, borderRadius: 4 }}
              >
                <View
                  style={{
                    height: 5,
                    borderRadius: 4,
                    backgroundColor: mint,
                    width: (Math.max(0, 100 - (elapsed * 100) / duration) +
                      "%") as `${number}%`,
                  }}
                />
              </View>
              <T face="title" size={narrow || height < 680 ? 20 : 26}>
                {question.prompt}
              </T>
              {question.options.map((v, i) => (
                <Pressable
                  key={v}
                  accessibilityRole="button"
                  accessibilityLabel={"Buzz " + (i + 1) + " · " + v}
                  disabled={!!locked}
                  onPress={() => buzz(i)}
                  style={[
                    u.button,
                    {
                      minHeight: 44,
                      backgroundColor: locked?.option === i ? pink : panel,
                    },
                  ]}
                >
                  <T
                    size={16}
                    color={locked?.option === i ? bg : ink}
                    style={{ textAlign: "center", flexShrink: 1 }}
                  >
                    {v}
                  </T>
                </Pressable>
              ))}
              <T color={muted}>
                {locked
                  ? "Miss · Answer locked"
                  : elapsed >= bot.ms
                    ? "Vesper missed · Your chance!"
                    : "Vesper buzzes at " + seconds(bot.ms)}
              </T>
            </>
          ) : last ? (
            <>
              <Label color={accent}>Round {match.log.length} / 5</Label>
              <T face="title" size={28}>
                {match.result ??
                  (winner === 0
                    ? "Your strike"
                    : winner === 1
                      ? "Vesper strikes"
                      : "No hit")}
              </T>
              <T color={muted}>
                {last.buzzes
                  .map(
                    (b, i) =>
                      (i ? "Bot" : "You") +
                      " · " +
                      (b
                        ? seconds(b.ms) +
                          (b.option === last.question.answer ? " ✓" : " ×")
                        : "—"),
                  )
                  .join("     ")}
              </T>
              <T>Answer · {last.question.options[last.question.answer]}</T>
              {busy ? (
                <Button title="Skip" onPress={skip} />
              ) : (
                <Button
                  title={match.result ? "Play again" : "Next round"}
                  onPress={run}
                />
              )}
            </>
          ) : (
            <>
              <Label color={accent}>Local practice · Bot</Label>
              <T face="title" size={34}>
                Trivia Clash
              </T>
              <T>
                Buzz first with the right answer to strike. A miss locks your
                answer. Equal times score no hit.
              </T>
              <T color={muted}>
                3 HP each · 5 rounds · 10 seconds per question
              </T>
              <Button title="Start clash" icon="ultimate" onPress={run} />
              <T size={13} color={muted}>
                Practice only. Earn Points in Train.
              </T>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
