import { LinearGradient } from "expo-linear-gradient";
import { Pressable } from "./feedback";
import React from "react";
import {
  Platform,
  Text,
  View,
  TextProps,
  ViewStyle,
  StyleSheet,
} from "react-native";
import Svg, { Path } from "react-native-svg";

const night = {
  light: false,
  accent: "#6ee9c3",
  ink: "#faf8ff",
  muted: "#beb9d9",
  pink: "#ff78ac",
  gold: "#ffd566",
  bg: "#100e20",
  panel: "#211e39",
  line: "#383451",
  aqua: "#72e6ff",
  nav: "#17142b",
  outer: "#080716",
  reward: "#37273a",
  intent: "#2c1c36",
  rim: "#58304c",
  guard: "#193950",
  attack: "#2f422a",
  locked: "#181629",
  training: "#2e284b",
};
const day: typeof night = {
  light: true,
  accent: "#007464",
  ink: "#173b4a",
  muted: "#486675",
  pink: "#ab2056",
  gold: "#8b5105",
  bg: "#f4fbfa",
  panel: "#ffffff",
  line: "#ccdfdf",
  aqua: "#086482",
  nav: "#ffffff",
  outer: "#e6f3f3",
  reward: "#ffedc5",
  intent: "#ffebf2",
  rim: "#edb4c9",
  guard: "#cff2ff",
  attack: "#d7f8df",
  locked: "#e6e6f2",
  training: "#daf5ee",
};
export const mint = "#00c493",
  onMint = "#00372c";
const webDay = {
  ...day,
  bg: "#effaf6",
  outer: "#d8f3ea",
  line: "#cce9df",
  accent: "#00765d",
  ink: "#143e37",
  muted: "#466961",
  training: "#d7f7eb",
  aqua: "#007776",
  locked: "#e4f4ef",
};
const webNight = {
  ...night,
  bg: "#15171c",
  outer: "#101216",
  nav: "#1c1f25",
  panel: "#22262d",
  line: "#373d46",
  accent: "#59dfbb",
  ink: "#f6f9fc",
  muted: "#b4bfca",
  training: "#293435",
  aqua: "#79dfec",
  locked: "#191b21",
  guard: "#203344",
  attack: "#223c38",
};
const paths = {
  book: "M3 5Q7 3 12 6Q17 3 21 5V20Q17 18 12 21Q7 18 3 20ZM12 6V21",
  cards: "M4 8L7 3L18 5M5 10H21V21H5ZM9 15H17",
  search: "M17 17L22 22M19 11A8 8 0 1 1 3 11A8 8 0 1 1 19 11",
  Shop: "M4 8H20L21 21H3ZM8 9V6A4 4 0 0 1 16 6V9",
  Leaderboard: "M2 21V11H8V21ZM9 21V4H15V21ZM16 21V14H22V21Z",
  audio: "M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19",
  muted: "M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15",

  Catalog: "M3 6L8 3Q12 10 16 3L21 6L19 12L17 11V21H7V11L5 12Z",
  Social:
    "M8 3A4 4 0 1 0 8 11A4 4 0 1 0 8 3M2 21V19Q8 10 14 19V21M17 8V16M13 12H21",
  tiles: "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM17 13L22 18L17 23L12 18Z",
  menu: "M3 5H21M3 12H21M3 19H21",
  reversal: "M4 11A8 8 0 1 1 6 18M4 4V11H11",
  Battle:
    "M3 2L7 3L19 15L15 19L3 7ZM16 15L21 20M13 20L20 13M14 7L18 3L22 2L21 6L17 10M4 14L10 20M8 16L3 21",
  Train:
    "M8 4A3 3 0 0 1 12 4V20A4 4 0 0 1 5 18A4 4 0 0 1 4 11A4 4 0 0 1 8 4M12 4A3 3 0 0 1 17 4A4 4 0 0 1 20 11A4 4 0 0 1 19 18A4 4 0 0 1 12 20M4 11L8 12M20 11L16 12M8 4V7M16 18L19 18",
  Create: "M3 21L8 20L21 7L17 3L4 16ZM13 7L17 11M6 3V9M3 6H9M17 15V21M14 18H20",
  basic: "M13 2L21 3L20 10L10 19L5 14ZM3 12L12 21M6 18L2 22M15 9L8 16",
  skill: "M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6ZM8 12L11 15L16 9",
  ultimate: "M13 2L4 14H11L10 22L20 9H13ZM3 4L5 6M19 17L21 19",
  crown: "M2 6L7 11L12 4L17 11L22 6L19 18H5ZM6 21H18",
  log: "M4 7A10 10 0 1 1 3 15M3 2V8H9M12 7V13L16 15",
  settings: "M3 6H7M12 6H21M3 18H12M17 18H21M7 4H12V8H7ZM12 16H17V20H12Z",
  coin: "M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2M12 7L16 12L12 17L8 12Z",
  flame:
    "M12 2.5Q18.5 8 18.5 14A6.5 6.5 0 0 1 5.5 14Q5.5 10.2 8.2 7.2Q8.3 9.6 9.8 10.4Q9.4 6.2 12 2.5ZM12 13Q14.4 15 14.4 16.8A2.4 2.4 0 0 1 9.6 16.8Q9.6 15 12 13Z",
  close: "M5 5L19 19M5 19L19 5",
  next: "M5 12H19M13 6L19 12L13 18",
  lock: "M5 10H19V21H5ZM8 10V6A4 4 0 0 1 16 6V10M12 14V17",
  play: "M6 3L21 12L6 21Z",
  speed: "M3 5L12 12L3 19ZM12 5L21 12L12 19Z",
  link: "M10 7L13 4A5 5 0 0 1 20 11L17 14M7 10L4 13A5 5 0 0 0 11 20L14 17M8 16L16 8",
};
export type IconName = keyof typeof paths;
export function Icon({
  id,
  size = 22,
  color,
}: {
  id: IconName;
  size?: number;
  color?: string;
}) {
  const { ink } = useTheme();
  color ??= ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        stroke={color}
        strokeWidth={2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        d={paths[id]}
      />
    </Svg>
  );
}
export function T({
  size = 15,
  color,
  face = "body",
  style,
  ...p
}: TextProps & {
  size?: number;
  color?: string;
  face?: "title" | "body" | "italic";
}) {
  const { ink } = useTheme();
  color ??= ink;
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      {...p}
      style={[{ color, fontFamily: face, fontSize: size }, style]}
    />
  );
}
export function Label({
  children,
  color,
}: {
  children: React.ReactNode;
  color?: string;
}) {
  const { muted } = useTheme();
  color ??= muted;
  return (
    <T
      size={13}
      color={color}
      face="title"
      style={{ letterSpacing: 1.5, textTransform: "uppercase" }}
    >
      {children}
    </T>
  );
}
export function Button({
  title,
  icon,
  onPress,
  color,
  style,
  disabled = false,
}: {
  title: string;
  icon?: IconName;
  onPress: () => void;
  color?: string;
  style?: ViewStyle;
  disabled?: boolean;
}) {
  const { u, accent, panel, bg, ink, light } = useTheme();
  color ??= accent;
  const primary = Platform.OS === "web" && color === accent;
  const fg = primary ? onMint : color === panel || color === bg ? ink : bg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        u.button,
        {
          backgroundColor: primary ? mint : color,
          overflow: primary ? "hidden" : undefined,
          opacity: disabled ? 0.44 : pressed ? 0.7 : 1,
        },
        style,
      ]}
    >
      {primary && light && (
        <LinearGradient
          pointerEvents="none"
          colors={["#98df9b", mint]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      {icon && <Icon id={icon} color={fg} size={19} />}
      <T
        face={Platform.OS === "web" ? "body" : "title"}
        color={fg}
        size={Platform.OS === "web" ? 16 : 18}
        style={
          Platform.OS === "web"
            ? { flexShrink: 1, textAlign: "center" }
            : undefined
        }
      >
        {title}
      </T>
    </Pressable>
  );
}
export function Action({
  id,
  label,
  go,
  color,
}: {
  id: IconName;
  label: string;
  go: () => void;
  color?: string;
}) {
  const { u } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={go}
      style={u.action}
    >
      <Icon id={id} color={color} />
    </Pressable>
  );
}
export function Heading({
  title,
  kicker,
  close,
}: {
  title: string;
  kicker: string;
  close?: () => void;
}) {
  const { u, accent } = useTheme();
  return (
    <View style={u.row}>
      <View>
        <Label color={accent}>{kicker}</Label>
        <T face="title" size={33}>
          {title}
        </T>
      </View>
      {close && <Action id="close" label="Close" go={close} />}
    </View>
  );
}
function makeTheme(palette: typeof night) {
  const { panel, line, ink } = palette;
  const u = StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    card: {
      backgroundColor: panel,
      borderRadius: 18,
      borderColor: line,
      borderWidth: 1,
      padding: 16,
      gap: 10,
    },
    pad: { paddingHorizontal: 18, paddingVertical: 14, gap: 14 },
    action: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    button: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      borderRadius: 28,
      minHeight: 49,
      paddingHorizontal: 13,
    },
    field: {
      fontFamily: "body",
      fontSize: 17,
      paddingHorizontal: 15,
      minHeight: 49,
      color: ink,
      borderRadius: 12,
      backgroundColor: panel,
      borderWidth: 1,
      borderColor: line,
    },
  });

  return { ...palette, u };
}
export const darkTheme = makeTheme(Platform.OS === "web" ? webNight : night),
  lightTheme = makeTheme(Platform.OS === "web" ? webDay : day);
export const Theme = React.createContext(darkTheme);
export const useTheme = () => React.useContext(Theme);
