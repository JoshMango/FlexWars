import { Pressable } from "./feedback";
import React from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { maxHP, powerFor, kit, legal, Move, moves, Stats } from "../game/duel";
import { T, Icon, useTheme } from "./ui";

export function Meter({
  name,
  s,
  right = false,
  large,
  small = false,
}: {
  name: string;
  s: Stats;
  right?: boolean;
  large: boolean;
  small?: boolean;
}) {
  const { ink, muted, light, aqua } = useTheme();
  const direction = right ? "row-reverse" : "row";
  const fill = s.hp <= 3 ? "#e1564f" : s.hp <= 6 ? "#f2ae2c" : "#12b487";
  return (
    <View style={{ flex: 1, gap: large ? 6 : 3 }}>
      <View
        style={{
          flexDirection: direction,
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: 3,
        }}
      >
        <T
          numberOfLines={1}
          face="title"
          size={small ? 16 : large ? 28 : 20}
          style={{ flexShrink: 1 }}
        >
          {name}
        </T>
        <T numberOfLines={1} size={small ? 11 : large ? 16 : 12}>
          {s.hp}/{maxHP(s.build)} HP
        </T>
      </View>
      <View
        style={{
          height: large ? 12 : 9,
          borderRadius: 8,
          backgroundColor: light ? "#bcd9d9" : "#464460",
          alignItems: right ? "flex-end" : "flex-start",
          overflow: "hidden",
        }}
      >
        <View
          style={{
            height: "100%",
            borderRadius: 8,
            width: `${(100 * s.hp) / maxHP(s.build)}%`,
            backgroundColor: fill,
          }}
        />
      </View>
      <View style={{ flexDirection: direction, alignItems: "center", gap: 4 }}>
        <Icon id="ultimate" size={15} color={aqua} />
        {[1, 2, 3, 4].map((n) => (
          <View
            key={n}
            style={{
              width: large ? 32 : 12,
              height: large ? 6 : 5,
              borderRadius: 4,
              backgroundColor:
                s.energy >= n ? "#12acd0" : light ? "#a6c3cf" : "#64657d",
            }}
          />
        ))}
        <T color={s.energy === 4 ? ink : muted} size={large ? 14 : 12}>
          {s.energy}/4
        </T>
      </View>
    </View>
  );
}

// Original solid move marks, with negative space cut into the blade, crest and lightning.
const marks = {
  basic:
    "M43 4L40 17L24 33L20 29L36 13L18 27L15 24L31 8ZM9 23L25 39L22 42L16 37L9 44L4 39L11 32L6 26Z",
  skill:
    "M24 3L42 10V21Q41 35 24 45Q7 35 6 21V10ZM23 10L13 14V21Q14 30 23 36ZM30 15L26 25H31L28 33L37 21H32L35 15Z",
  ultimate: "M28 2L7 27H21L17 46L41 18H27ZM8 3L17 12L11 16ZM40 45L31 37L36 32Z",
};
export function Moves({
  p,
  commit,
  size,
  compact,
}: {
  p: Stats;
  commit: (move: Move) => void;
  size: number;
  compact: boolean;
}) {
  const { muted, ink, light, panel } = useTheme();
  return (
    <View style={styles.moves}>
      {moves.map((move, i) => {
        const enabled = legal(p, move);
        const color = enabled
          ? ["#009b81", "#277bd1", "#ed9210"][i]
          : light
            ? "#7b949f"
            : "#767692";
        const detail =
          !enabled && i === 1
            ? "1 turn cooldown"
            : i === 2
              ? "4 energy"
              : "+2 energy";
        const info =
          powerFor(move, p.build) + (i === 1 ? " hit · 4 guard" : " damage");
        const large = size >= 84;
        return (
          <Pressable
            key={move}
            accessibilityLabel={kit[move].name}
            accessibilityHint={info + ", " + detail}
            accessibilityState={{ disabled: !enabled }}
            accessibilityRole="button"
            disabled={!enabled}
            onPress={() => commit(move)}
            style={({ pressed }) => [
              styles.move,
              pressed && { transform: [{ scale: 0.93 }] },
            ]}
          >
            <View
              style={[
                styles.disc,
                { height: size, width: size, backgroundColor: panel },
              ]}
            >
              <Svg width={size} height={size} viewBox="0 0 100 100">
                <Circle
                  cx="50"
                  cy="50"
                  r="46"
                  fill={panel}
                  stroke={color}
                  strokeWidth="3"
                />
                <Circle cx="50" cy="50" r="40" fill={color} />
                <Path
                  fill="white"
                  fillRule="evenodd"
                  d={marks[move]}
                  transform="translate(21 21) scale(1.2)"
                />
                {move === "ultimate" && p.energy === 2 && (
                  <Path
                    d="M50 4A46 46 0 0 1 50 96"
                    fill="none"
                    stroke="#ffa213"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                )}
              </Svg>
              {!enabled && (
                <View
                  style={{
                    position: "absolute",
                    right: 0,
                    bottom: 0,
                    padding: 4,
                    borderRadius: 16,
                    backgroundColor: panel,
                  }}
                >
                  <Icon id={i === 1 ? "log" : "lock"} size={16} color={muted} />
                </View>
              )}
            </View>
            <T
              color={enabled ? ink : muted}
              size={large ? 23 : compact ? 16 : 19}
              face="title"
            >
              {kit[move].name}
            </T>
            <T size={large ? 15 : 12} color={muted}>
              {info}
            </T>
            <T size={large ? 14 : 12} color={muted}>
              {detail}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  moves: {
    flexDirection: "row",
    alignSelf: "center",
    maxWidth: 620,
    width: "100%",
  },
  move: { flex: 1, alignItems: "center", gap: 1 },
  disc: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 60,
    shadowColor: "#123b55",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.23,
    shadowRadius: 7,
    elevation: 5,
    marginBottom: 2,
  },
});
