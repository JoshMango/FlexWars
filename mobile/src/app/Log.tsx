import React, { useState } from "react";
import { View, TextInput, Share, Pressable } from "react-native";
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
  const defense = parseInvite(code.trim());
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
      {s.matches.map((m) => (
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
          save({
            ...s,
            defense: { rules: "duel.v1", fighter: s.fighter, plan },
          });
          report("Defense saved");
        }}
      />
      {!!status && <T color={accent}>{status}</T>}
      <T color={muted}>
        Saved · {s.defense.fighter.name} /{" "}
        {s.defense.plan.map((m) => kit[m].name).join(" · ")}
      </T>
      <TextInput
        accessibilityLabel="Defense code"
        style={u.field}
        value={saved}
        editable={false}
        selectTextOnFocus
      />
      <Button
        title="Share saved code"
        icon="link"
        color={panel}
        onPress={() => {
          void Share.share({ message: saved }).catch(() =>
            report("Select and copy the saved code above."),
          );
        }}
      />
      <TextInput
        accessibilityLabel="Friend code"
        placeholder="Paste a friend’s FW1 code"
        placeholderTextColor={muted}
        style={u.field}
        maxLength={1600}
        value={code}
        onChangeText={set}
      />
      {code && !defense ? (
        <T color={pink}>This code is invalid or incomplete.</T>
      ) : null}
      {locked && <T color={muted}>Finish your current duel first.</T>}
      <Button
        title={
          defense ? "Fight " + defense.fighter.name : "Fight a saved defense"
        }
        disabled={!defense || !!locked}
        onPress={() => {
          if (defense) {
            save({ ...s, battle: fight(s, defense) });
            enter();
          }
        }}
      />
      <T color={muted}>
        Results stay on this device. Local challenges award no currency or
        crown.
      </T>
    </View>
  );
}
