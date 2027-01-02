import React from "react";
import { StyleSheet } from "react-native";
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

// Keep the horizon aligned with the platform and the sun round in any viewport.
export function Daybreak({ aspect }: { aspect: number }) {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const unit = 1 / safeAspect;
  return (
    <Svg
      width="100%"
      height="100%"
      style={StyleSheet.absoluteFill}
      viewBox="0 0 600 600"
      preserveAspectRatio="none"
    >
      <Defs>
        <LinearGradient id="morning" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#c8f5ff" />
          <Stop offset="0.26" stopColor="#69ccf4" />
          <Stop offset="0.52" stopColor="#fff5c7" />
          <Stop offset="0.8" stopColor="#7dd5c1" />
        </LinearGradient>
        <LinearGradient id="ridge" x2="0%" y2="100%">
          <Stop offset="0" stopColor="#5eb4cd" />
          <Stop offset="1" stopColor="#dbf6d6" />
        </LinearGradient>
      </Defs>
      <Rect width="600" height="600" fill="url(#morning)" />
      <G transform={`translate(300 237) scale(${unit} 1)`} fill="#fffde2">
        <Circle r="120" opacity=".14" />
        <Circle r="89" opacity=".32" />
        <Circle r="65" />
      </G>
      <Path
        fill="#fff"
        opacity=".72"
        d="M0 183Q18 161 43 171Q69 140 106 178Q119 170 139 188L209 194H0ZM600 132Q550 105 530 154Q492 139 479 170Q465 165 454 176L376 185H600ZM0 224Q68 203 87 218L181 230H0ZM600 203Q559 182 549 206Q513 196 476 227L332 237H600Z"
      />
      <Path
        fill="#fff"
        d="M0 197H151L65 201H0ZM166 215L238 213L218 216ZM530 194L600 188V194ZM331 231L422 225L400 231Z"
      />
      <Path
        fill="url(#ridge)"
        d="M0 220L92 284L163 209L227 283L258 259L307 303L346 265L378 277L451 200L542 272L600 225V406H0Z"
      />
      <Path
        fill="#eafffa"
        d="M114 261L163 209L217 271L175 242L170 250L155 236ZM398 256L451 200L510 247L457 226L451 236L442 225Z"
      />
      <Path
        fill="#80cfd1"
        d="M0 201L65 254L99 248L140 307L204 283L302 345L374 292L391 303L436 256L522 296L600 190V413H0Z"
      />
      <Path
        fill="#57b4ab"
        d="M0 263Q144 290 190 344Q303 390 428 320Q508 263 600 264V480H0Z"
      />
      <Path
        fill="#349992"
        d="M0 296Q145 312 216 376L334 381Q483 325 600 283V600H0Z"
      />
      {[0, 1].map((side) => (
        <G
          key={side}
          transform={side ? "translate(600 0) scale(-1 1)" : undefined}
        >
          {Array.from({ length: 17 }, (_, i) => {
            const h = (1 - i / 22) * (0.6 + ((i * 37 + side * 19) % 10) / 13);
            return (
              <G
                key={i}
                transform={`translate(${i * 14} ${324 + i * 4}) scale(${Math.min(1.2, unit) * h} ${h})`}
              >
                <Path
                  fill={i % 2 ? "#257e7d" : "#2d9282"}
                  d="M-23 0L-9 -24H-17L-6 -44H-12L0 -73L12 -44H6L17 -24H9L23 0Z"
                />
                <Path fill="#59c09d" d="M0 0V-73L12 -44H6L17 -24H9L23 0Z" />
              </G>
            );
          })}
          <Path fill="#93dfac" d="M0 332L259 392L315 400V600H0Z" />
          <Path fill="#64cba3" d="M0 365L300 408H0Z" />
        </G>
      ))}
      <G
        transform={`translate(320 195) scale(${unit * 0.7} .7)`}
        fill="#468ba5"
      >
        <Path d="M0 0Q8 -2 13 4Q18 -4 30 -4Q20 -2 13 9Q10 3 0 0ZM33 18Q39 16 43 21Q49 14 55 16L43 25ZM-93 25Q-87 24 -83 28Q-80 22 -72 22L-83 32Z" />
      </G>
    </Svg>
  );
}
