import React from "react";
import Svg, { Circle, Path, Ellipse } from "react-native-svg";
import type { Perk } from "../game/duel";

export function PerkArt({ kind }: { kind: Perk }) {
  const heart = kind === "heart",
    guard = kind === "guard";
  const color = heart ? "#ed4774" : guard ? "#3d8ce7" : "#ffac32",
    edge = heart ? "#a92a57" : guard ? "#2054a7" : "#ce641a";
  return (
    <Svg
      width={66}
      height={66}
      viewBox="0 0 80 80"
      accessibilityLabel={kind + " perk icon"}
    >
      <Circle cx={40} cy={40} r={37} fill={color} opacity={0.16} />
      <Ellipse cx={40} cy={67} rx={19} ry={3} fill={edge} opacity={0.2} />
      {heart ? (
        <>
          <Path
            d="M39 64C32 60 8 45 13 29Q19 14 39 24Q60 13 66 29C71 46 47 61 39 64Z"
            fill={edge}
          />
          <Path
            d="M39 59C32 55 10 42 14 28Q20 14 39 25Q60 12 65 28C69 43 47 56 39 59Z"
            fill={color}
          />
          <Path d="M38 22Q34 5 56 8Q53 20 38 22" fill="#23bc73" />
          <Path d="M36 30H44V36H50V44H44V50H36V44H30V36H36Z" fill="white" />
          <Ellipse cx={24} cy={27} rx={5} ry={3} fill="#ffa8be" />
        </>
      ) : guard ? (
        <>
          <Path d="M40 9L66 20V35Q66 56 40 68Q14 56 14 35V20Z" fill={edge} />
          <Path d="M40 10L65 20V33Q65 51 40 63Q15 51 15 33V20Z" fill={color} />
          <Path
            d="M40 15L59 23V34Q59 48 40 57Q21 48 21 34V23Z"
            fill="#93edff"
          />
          <Path d="M40 20L55 26V34Q55 45 40 52Z" fill={color} />
          <Path
            d="M40 24Q42 34 51 35Q42 37 40 46Q38 37 29 35Q38 33 40 24"
            fill="white"
          />
        </>
      ) : (
        <>
          <Path
            d="M40 7L48 23L65 16L59 32L74 40L57 47L63 62L47 56L40 71L33 56L17 62L23 47L6 40L21 32L15 16L32 23Z"
            fill={color}
          />
          <Circle cx={40} cy={40} r={19} fill={edge} />
          <Circle cx={40} cy={38} r={18} fill="#ffe469" />
          <Path
            d="M40 18Q43 36 57 38Q43 41 40 58Q37 41 23 38Q37 36 40 18"
            fill="white"
          />
        </>
      )}
      <Path d="M67 5L69 12L76 14L69 16L67 23L65 16L58 14L65 12Z" fill={color} />
    </Svg>
  );
}
