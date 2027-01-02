import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { Save } from "../data/profile";
import { buildOf, costFor } from "../game/challenge";
import { items, maxHP, powerFor } from "../game/duel";
import { Icon, mint, T, useTheme } from "./ui";

export function PipSummary({
  s,
  upgrade = false,
}: {
  s: Save;
  upgrade?: boolean;
}) {
  const { u, accent, muted, panel, line, light, training } = useTheme();
  const build = buildOf(s),
    next = upgrade && s.level < 5 ? { ...build, level: s.level + 1 } : build;
  const target = costFor(s.level);
  return (
    <View
      style={{
        backgroundColor: panel,
        borderRadius: 22,
        marginTop: -12,
        marginHorizontal: 10,
        paddingHorizontal: 16,
        paddingTop: 17,
        paddingBottom: 19,
        gap: 14,
      }}
    >
      <View style={{ alignItems: "center", gap: 7 }}>
        <T face="body" size={28} numberOfLines={1}>
          {s.fighter.name}
        </T>
        <View style={[u.row, { justifyContent: "center" }]}>
          {[
            "Level " + s.level,
            build.perk ? items[build.perk].name : "No perk",
          ].map((v, i) => (
            <View
              key={v}
              style={[
                u.row,
                {
                  gap: 5,
                  backgroundColor: i ? training : light ? "#fff1d6" : "#453929",
                  paddingHorizontal: 11,
                  paddingVertical: 4,
                  borderRadius: 18,
                },
              ]}
            >
              <Icon
                id={i ? "skill" : "crown"}
                color={i ? accent : light ? "#966016" : "#ffcc70"}
                size={15}
              />
              <T color={i ? accent : light ? "#885213" : "#ffcc70"} size={14}>
                {v}
              </T>
            </View>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: "row" }}>
        {(["hp", "basic", "skill", "ultimate"] as const).map((move, i) => {
          const value = move === "hp" ? maxHP(build) : powerFor(move, build);
          const diff =
            (move === "hp" ? maxHP(next) : powerFor(move, next)) - value;
          return (
            <View
              key={move}
              style={{
                flex: 1,
                alignItems: "center",
                gap: 3,
                borderLeftColor: line,
                borderLeftWidth: i ? 1 : 0,
              }}
            >
              <T face="title" size={21}>
                {value}
                {diff > 0 && (
                  <T face="title" size={16} color={accent}>
                    {" "}
                    +{diff}
                  </T>
                )}
              </T>
              <T size={13} color={muted}>
                {["HP", "Basic", "Skill", "Ultimate"][i]}
              </T>
            </View>
          );
        })}
      </View>
      <View style={{ gap: 7 }}>
        <View style={u.row}>
          <T size={14} color={muted}>
            {s.level === 5 ? "Max level" : "Next · Level " + (s.level + 1)}
          </T>
          <T size={14} color={accent}>
            {s.level === 5
              ? s.points
              : Math.min(target, s.points) + " / " + target}{" "}
            Points
          </T>
        </View>
        <View
          style={{
            height: 5,
            borderRadius: 4,
            overflow: "hidden",
            backgroundColor: line,
          }}
        >
          <LinearGradient
            colors={["#99dd99", mint]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              height: 5,
              width: ((s.level === 5
                ? 100
                : Math.min(100, (s.points * 100) / target)) +
                "%") as `${number}%`,
            }}
          />
        </View>
      </View>
    </View>
  );
}
