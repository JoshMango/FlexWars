import React, { useEffect, useState } from "react";
import { Animated, Platform, StyleSheet } from "react-native";
import Svg, {
  Path,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Circle,
  G,
} from "react-native-svg";

// Two banks of clouds travel at different speeds behind the 3D world.
export function Cloudscape({
  light,
  aspect,
  step,
  reduced,
}: {
  light: boolean;
  aspect: number;
  step: number;
  reduced: boolean;
}) {
  const altitude = step === -1 ? 1 : step === 0 || step === 5 ? 0 : 0.65;
  const [lift] = useState(() => new Animated.Value(altitude));
  useEffect(() => {
    if (reduced) {
      lift.setValue(altitude);
      return;
    }
    const a = Animated.timing(lift, {
      toValue: altitude,
      duration: 700,
      useNativeDriver: Platform.OS !== "web",
    });
    a.start();
    return () => a.stop();
  }, [lift, altitude, reduced]);
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const cloud = light ? "#ffffff" : "#64599d";
  return (
    <>
      <Svg
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 600 600"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="breeze" x2="0%" y2="100%">
            <Stop stopColor={light ? "#399cea" : "#161b48"} />
            <Stop offset="0.46" stopColor={light ? "#70e1fb" : "#4b3a8c"} />
            <Stop offset="0.78" stopColor={light ? "#ffefbd" : "#c76797"} />
            <Stop offset="1" stopColor={light ? "#cdf3f4" : "#422d71"} />
          </LinearGradient>
          <RadialGradient id="sunrise">
            <Stop stopColor={light ? "#fffdda" : "#ffb9f6"} />
            <Stop
              offset="1"
              stopColor={light ? "#fffbe7" : "#ffe7cd"}
              stopOpacity="0"
            />
          </RadialGradient>
        </Defs>
        <Rect width="600" height="600" fill="url(#breeze)" />
        <G transform={"translate(300 312) scale(" + 1 / safeAspect + " 1)"}>
          <Circle r="289" fill="url(#sunrise)" opacity="0.68" />
          {Array.from({ length: 18 }, (_, i) => (
            <Path
              key={i}
              transform={"rotate(" + i * 20 + ")"}
              d="M0 0L-80 -850H45Z"
              fill="#fff"
              opacity={i % 2 ? 0.08 : 0.045}
            />
          ))}
        </G>
        {Array.from({ length: 36 }, (_, i) => (
          <Path
            key={i}
            transform={
              "translate(" +
              ((17 + i * 119) % 600) +
              " " +
              ((23 + i * i * 47) % 540) +
              ") scale(" +
              (0.5 + (i % 4) * 0.26) / safeAspect +
              " " +
              (0.5 + (i % 4) * 0.26) +
              ")"
            }
            fill="#fff"
            opacity={i % 2 ? 0.85 : 0.58}
            d="M0 -5Q.6 -.4 3.7 0Q.6 .45 0 5Q-.6 .45 -3.7 0Q-.6 -.4 0 -5Z"
          />
        ))}
      </Svg>
      {[0, 1].map((layer) => (
        <Animated.View
          key={layer}
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [
                {
                  translateY: lift.interpolate({
                    inputRange: [0, 1],
                    outputRange: [layer ? -135 : -76, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 600 600"
            preserveAspectRatio="none"
          >
            <G
              transform={
                layer ? "translate(0 0)" : "translate(600 -125) scale(-1 1)"
              }
              opacity={layer ? 1 : 0.51}
            >
              <Path
                fill={cloud}
                d="M-10 326Q45 318 59 370Q102 362 117 418Q170 394 209 459Q308 445 344 482Q410 423 452 444Q474 392 524 405Q526 356 575 362Q577 334 610 329V840H-10Z"
              />
              <Path
                fill={light ? "#daf6ff" : "#443772"}
                d="M-10 394Q25 346 73 394Q90 397 108 443Q161 407 193 480Q234 462 325 510Q360 470 408 482Q442 435 475 453Q503 414 540 423Q572 367 610 401V840H-10Z"
              />
              <Path
                fill={light ? "#f4fffc" : "#272045"}
                d="M-10 449Q28 447 55 495Q130 451 177 518Q217 503 257 537Q337 490 398 521Q450 463 504 489Q545 431 610 454V840H-10Z"
              />
            </G>
          </Svg>
        </Animated.View>
      ))}
    </>
  );
}
