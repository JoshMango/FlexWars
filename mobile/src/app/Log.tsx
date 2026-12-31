import { Pressable } from "./feedback";
import React, { useState } from "react";
import { View, TextInput, Platform } from "react-native";
import { ShareCode } from "./ShareCode";
import { readReturn, receive, saveDefense } from "../game/returns";
import { Screen } from "./Battle";
import { badges, fight, Match } from "../data/profile";
import { invitation, parseInvite } from "../characters/catalog";
import { kit, Move, moves, planValid } from "../game/duel";
import { Heading, Button, Icon, T, Label, useTheme } from "./ui";
export function Log({
  s,
  save,
  exit,
  play,
  enter,
}: Screen & { exit: () => void; play: (m: Match) => void; enter: () => void }) {
  const { u, gold, muted, panel, accent, pink } = useTheme();
  const [plan, update] = useState(s.defense.plan),
    [code, set] = useState(""),
    [status, report] = useState("");
  const [all, expand] = useState(false);
  const defense = parseInvite(code.trim());
  const reply = readReturn(s, code.trim());
  const duplicate = reply && s.inbox?.some((x) => x.code === reply.code);
  const saved = invitation(s.defense.fighter, s.defense.plan);
  const locked =
    s.battle && !s.battle.log.at(-1)?.result && s.battle.log.length > 0;
  function cycle(i: number) {
    const next = plan.slice();
    next[i] = moves[(moves.indexOf(next[i]) + 1) % 3];
    update(next);
    report("");
  }
  return (
    <View style={u.pad}>
      <Heading
        title="FIGHT RECORD"
        kicker={s.guest + "   /   Offline"}
        close={exit}
      />
      <Label>Achievements</Label>
      {badges(s).map(([name, ok]) => (
        <View key={name} style={u.row}>
          <T color={ok ? gold : muted}>{name}</T>
          <Icon id={ok ? "crown" : "lock"} color={ok ? gold : muted} />
        </View>
      ))}
      <Label>Local matches · {s.matches.length}</Label>
      {!s.matches.length && (
        <T color={muted}>Finish a duel to see the replay here.</T>
      )}
      {s.matches.slice(0, all ? 50 : 3).map((m) => (
        <Pressable
          key={m.id}
          accessibilityRole="button"
          accessibilityLabel={"Replay " + m.id}
          onPress={() => play(m)}
          style={[u.row, { paddingVertical: 7 }]}
        >
          <T>
            #{m.id} {m.enemy.fighter.name} · {m.log.at(-1)?.result}
          </T>
          <Icon id="play" color={accent} />
        </Pressable>
      ))}
      {s.matches.length > 3 && (
        <Button
          title={all ? "Show recent" : "Show all matches"}
          color={panel}
          onPress={() => expand(!all)}
        />
      )}
      <Label>Defense inbox · unverified</Label>
      {s.inbox?.length ? (
        s.inbox.map(({ code, match }) => (
          <Pressable
            key={code}
            accessibilityRole="button"
            accessibilityLabel={
              "Defense replay against " + match.enemy.fighter.name
            }
            onPress={() => play(match)}
            style={[u.row, { minHeight: 45 }]}
          >
            <T>
              {match.enemy.fighter.name} · {match.log.at(-1)?.result} for{" "}
              {match.player.name}
            </T>
            <Icon id="play" color={accent} />
          </Pressable>
        ))
      ) : (
        <T color={muted}>
          Paste a friend&apos;s FR1 result below to see how your defense
          performed.
        </T>
      )}
      <Label>Offline challenge · unverified</Label>
      <T>
        Tap each round to set your defense. Save a copy of your current fighter
        and send its code to a friend.
      </T>
      <View style={u.row}>
        {plan.map((m: Move, i) => (
          <Button
            key={i}
            title={i + 1 + "  " + kit[m].name}
            style={{ flex: 1, paddingHorizontal: 2 }}
            color={panel}
            onPress={() => cycle(i)}
          />
        ))}
      </View>
      {!planValid(plan) && (
        <T color={pink}>
          Use Ultimate only in round 3. Leave one round between Skills.
        </T>
      )}
      <Button
        title="Save defense"
        disabled={!planValid(plan)}
        onPress={() => {
          save(saveDefense(s, { rules: "duel.v1", fighter: s.fighter, plan }));
          report("Defense saved");
        }}
      />
      {!!status && <T color={accent}>{status}</T>}
      <T color={muted}>
        Saved · {s.defense.fighter.name} /{" "}
        {s.defense.plan.map((m) => kit[m].name).join(" · ")}
      </T>
      <ShareCode code={saved} />
      <TextInput
        accessibilityLabel="Friend code"
        placeholder="Paste an FW1 defense or FR1 result"
        placeholderTextColor={muted}
        style={u.field}
        maxLength={3200}
        autoCapitalize="none"
        autoCorrect={false}
        value={code}
        onChangeText={set}
      />
      {code && !defense && !reply ? (
        <T color={pink}>Invalid code or no matching saved defense.</T>
      ) : null}
      {locked && !reply && <T color={muted}>Finish your current duel first.</T>}
      {reply ? (
        <Button
          title={duplicate ? "View saved replay" : "Save defense replay"}
          onPress={() => {
            save(
              receive(s, code.trim(), Platform.OS === "web" ? Infinity : 20),
            );
            play(reply.match);
          }}
        />
      ) : (
        <Button
          title={
            defense ? "Fight " + defense.fighter.name : "Fight a saved defense"
          }
          disabled={!defense || !!locked || !!s.journey}
          onPress={() => {
            if (defense) {
              save({ ...s, battle: fight(s, defense) });
              enter();
            }
          }}
        />
      )}
      <T color={muted}>
        Codes are shared manually. Local challenges and imported results award
        no currency or crown.
      </T>
    </View>
  );
}
