import React, { useEffect, useState } from "react";
import { Animated, Platform, View } from "react-native";
import Svg, { G, Path, Defs, LinearGradient, Stop } from "react-native-svg";
import { useFeedback } from "./feedback";

const letters = [
  "M0 0H56V19H23V30H49V49H23V76H0Z",
  "M0 0H24V55H50V76H0Z",
  "M0 0H53V18H22V28H47V46H22V57H53V76H0Z",
  "M0 0H26L34 19L46 0H70L48 35L69 76H43L33 53L20 76H-5L19 36Z",
  "M0 0H23L26 40L38 4H54L57 41L69 0H91L66 76H43L40 45L29 76H7Z",
  "M0 76L23 0H52L68 76H44L42 63H27L23 76ZM30 47H40L37 22Z",
  "M0 76V0H35Q62 0 62 24Q62 41 49 45L66 76H40L28 51H23V76ZM23 34H30Q40 34 40 25Q40 17 30 17H23Z",
  "M56 5L49 23Q31 14 24 20Q19 24 34 29Q62 36 58 55Q54 85 3 73L0 52Q26 63 33 56Q38 51 20 46Q-3 39 2 19Q7 -8 56 5Z",
];
const offsets = [0, 59, 113, 168, 242, 321, 390, 456];
const edge = "#103f65";
function Mark() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 580 154"
      accessibilityLabel="FlexWars"
    >
      <Defs>
        <LinearGradient x2="0%" y2="100%" id="snow">
          <Stop stopColor="#fff" />
          <Stop offset="0.57" stopColor="#fff" />
          <Stop offset="0.58" stopColor="#c8f7ff" />
          <Stop offset="1" stopColor="#80e6f4" />
        </LinearGradient>
        <LinearGradient x2="0%" y2="100%" id="lemon">
          <Stop stopColor="#fffaab" />
          <Stop offset="0.55" stopColor="#ffe350" />
          <Stop offset="0.56" stopColor="#ffcb28" />
          <Stop offset="1" stopColor="#ff9732" />
        </LinearGradient>
      </Defs>
      <G transform="rotate(-4 290 77) translate(43 30) skewX(-9)">
        {[0, 1, 2, 3].map((layer) => (
          <G
            key={layer}
            transform={"translate(0 " + [10, 10, 0, 0][layer] + ")"}
          >
            {letters.map((d, i) => (
              <Path
                key={i}
                d={d}
                fillRule="evenodd"
                transform={
                  "translate(" +
                  offsets[i] +
                  " " +
                  (i === 3 || i === 4 ? -4 : 0) +
                  ")"
                }
                strokeLinejoin="round"
                strokeWidth={[24, 17, 14, 2.6][layer]}
                stroke={["#fff", edge, edge, i < 4 ? "#fff" : "#fff4a0"][layer]}
                fill={layer < 3 ? edge : i < 4 ? "url(#snow)" : "url(#lemon)"}
              />
            ))}
          </G>
        ))}
      </G>
      <Path
        d="M512 1Q513 17 531 19Q514 20 512 38Q510 20 493 19Q510 17 512 1M74 99Q75 111 89 112Q76 113 74 127Q72 114 60 112Q72 111 74 99"
        fill="#fff"
      />
    </Svg>
  );
}

// Spring in from a distinct direction, then settle before the next action.
export function Arrival({
  children,
  x = 0,
  y = 0,
  delay = 0,
  logo = false,
}: {
  children: React.ReactNode;
  x?: number;
  y?: number;
  delay?: number;
  logo?: boolean;
}) {
  const { reduced } = useFeedback();
  const [value] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      value.setValue(1);
      return;
    }
    const anim = Animated.spring(value, {
      toValue: 1,
      tension: logo ? 98 : 156,
      friction: logo ? 6 : 10,
      delay,
      useNativeDriver: Platform.OS !== "web",
    });
    anim.start();
    return () => anim.stop();
  }, [reduced, value, delay, logo]);
  const map = (a: number, b: number) =>
    value.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  return (
    <Animated.View
      style={{
        opacity: value.interpolate({
          inputRange: [0, 0.32],
          outputRange: [0, 1],
          extrapolate: "clamp",
        }),
        transform: [
          { perspective: 950 },
          { translateX: map(x, 0) },
          { translateY: map(y, 0) },
          {
            rotateX: value.interpolate({
              inputRange: [0, 1],
              outputRange: [logo ? "65deg" : "-14deg", "0deg"],
            }),
          },
          {
            rotateZ: value.interpolate({
              inputRange: [0, 1],
              outputRange: [logo ? "-14deg" : x > 0 ? "5deg" : "-4deg", "0deg"],
            }),
          },
          { scale: map(logo ? 0.24 : 0.86, 1) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function Title({ size }: { size: number }) {
  return (
    <Arrival logo y={-86}>
      <View style={{ width: size, height: (size * 154) / 580 }}>
        <Mark />
      </View>
    </Arrival>
  );
}
