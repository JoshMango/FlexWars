import { Pressable } from "./feedback";
import { useWide } from "./browser";
import React, { useState } from "react";
import { PipSummary } from "./PipSummary";
import { Platform, View, TextInput, Switch } from "react-native";
import { Arena } from "../arena/Arena";
import { usePlayback } from "../arena/playback";
import {
  clean,
  coats,
  colors,
  effects,
  Fighter,
  rival,
} from "../characters/catalog";
import { buyShades } from "../data/profile";
import { Screen } from "./Battle";
import { Button, Heading, Icon, Label, T, useTheme } from "./ui";
export function Studio({ s, save, catalog }: Screen & { catalog: () => void }) {
  const { u, gold, accent, muted, panel, ink, light } = useTheme();
  const wide = useWide(),
    web = Platform.OS === "web";
  const f = s.fighter;
  const [name, rename] = useState(f.name),
    [signature, sign] = useState(f.signature);
  const patch = (values: Partial<Fighter>) =>
    save((current) => ({
      ...current,
      fighter: { ...current.fighter, ...values },
    }));
  const { shot, busy, play, skip } = usePlayback(s.settings);
  const [staticPreview, preview] = useState(false);
  function palette(kind: "coat" | "color", list: string[]) {
    return (
      <View style={[u.row, { justifyContent: "space-evenly" }]}>
        {list.map((c, i) => (
          <Pressable
            key={c}
            accessibilityRole="button"
            accessibilityLabel={kind + " " + (i + 1)}
            onPress={() => patch({ [kind]: i })}
            style={{
              height: 44,
              width: 44,
              backgroundColor: c,
              borderRadius: 22,
              borderWidth: f[kind] === i ? 3 : 0,
              borderColor: ink,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {f[kind] === i && <Icon id="Create" color="#100e20" />}
          </Pressable>
        ))}
      </View>
    );
  }
  return (
    <View
      style={
        wide
          ? {
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 36,
              gap: 32,
            }
          : undefined
      }
    >
      <View style={wide ? { flex: 1, gap: web ? 0 : 15 } : undefined}>
        {!web && (
          <View style={{ paddingHorizontal: 18 }}>
            <Heading title="FIGHTER LAB" kicker="Create   /   Autosaved" />
          </View>
        )}
        <View
          style={wide ? { borderRadius: 22, overflow: "hidden" } : undefined}
        >
          <Arena
            height={wide ? (web ? 350 : 400) : 232}
            light={light}
            studio
            fighters={[f, rival]}
            shot={shot}
            lite={s.settings.lite}
            reduced={s.settings.reduced}
          />
        </View>
        {web && <PipSummary s={s} />}
        <View style={u.pad}>
          <View style={[u.row, web && { justifyContent: "center" }]}>
            {!web && (
              <T face="title" size={25} numberOfLines={1} style={{ flex: 1 }}>
                {f.name}
              </T>
            )}
            <Button
              icon={busy ? "speed" : "play"}
              title={busy ? "Skip" : "Preview Ultimate"}
              onPress={() => {
                if (busy) skip();
                else if (s.settings.reduced || s.settings.lite)
                  preview(!staticPreview);
                else play([{ actor: 0, move: "ultimate" }]);
              }}
            />
            {web && (
              <Button title="Open shop" color={panel} onPress={catalog} />
            )}
          </View>
          {!web && <Button title="Open shop" icon="Create" onPress={catalog} />}
          {(busy || staticPreview) && (
            <T color={light ? ink : colors[f.color]} size={22} face="italic">
              {f.signature} · {f.effect}
            </T>
          )}
        </View>
      </View>
      <View
        style={[
          u.pad,
          wide && { width: "45%", gap: 16 },
          web && {
            backgroundColor: panel,
            borderRadius: 22,
            marginHorizontal: wide ? 0 : 10,
            paddingVertical: 20,
          },
        ]}
      >
        {web && (
          <View style={u.row}>
            <T face="title" size={21}>
              FIGHTER LAB
            </T>
            <T color={accent}>Autosaved</T>
          </View>
        )}
        <Label>Fighter name</Label>
        <TextInput
          accessibilityLabel="Fighter name"
          style={u.field}
          maxLength={12}
          value={name}
          onChangeText={(v) => {
            const n = clean(v, 12);
            rename(n);
            if (n.trim()) patch({ name: n.trim() });
          }}
          onBlur={() => rename(f.name)}
        />
        <Label>Raincoat</Label>
        {palette("coat", coats)}
        <View style={u.row}>
          <Icon id={s.crown ? "crown" : "lock"} color={gold} />
          <T color={s.crown ? gold : muted} style={{ flex: 1 }}>
            {s.crown
              ? "Exhibition crown"
              : "Finish an exhibition to earn the crown"}
          </T>
          <Switch
            accessibilityLabel="Wear crown"
            disabled={!s.crown}
            value={f.crown}
            onValueChange={(crown) => patch({ crown })}
            trackColor={{ true: accent }}
          />
        </View>
        {s.shadesOwned ? (
          <View style={u.row}>
            <T color={gold}>Solar shades</T>
            <Switch
              accessibilityLabel="Wear shades"
              value={!!f.shades}
              onValueChange={(shades) => patch({ shades })}
              trackColor={{ true: accent }}
            />
          </View>
        ) : (
          <Button
            title="Buy Solar shades · 30 Points"
            icon="coin"
            color={gold}
            disabled={s.points < 30}
            onPress={() => save(buyShades(s))}
          />
        )}
        <Label>Ultimate name</Label>
        <TextInput
          accessibilityLabel="Ultimate name"
          maxLength={20}
          value={signature}
          style={u.field}
          onChangeText={(v) => {
            const n = clean(v, 20);
            sign(n);
            if (n.trim()) patch({ signature: n.trim() });
          }}
          onBlur={() => sign(f.signature)}
        />
        <Label>Effect &amp; color</Label>
        <View style={u.row}>
          {effects.map((effect) => (
            <Button
              key={effect}
              title={effect}
              style={{ flex: 1 }}
              color={effect === f.effect ? accent : panel}
              onPress={() => patch({ effect })}
            />
          ))}
        </View>
        {palette("color", colors)}
        <T color={muted}>
          Changes apply to your next fight. Active duels and saved defenses keep
          their original look.
        </T>
      </View>
    </View>
  );
}
