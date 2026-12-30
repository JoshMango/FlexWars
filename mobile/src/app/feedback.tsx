import React, { useContext, useRef, useEffect } from "react";
import {
  Animated,
  Platform,
  Pressable as Native,
  PressableProps,
} from "react-native";
import { useAudioPlayer } from "expo-audio";
import type { Save } from "../data/profile";

type Sound = "pop" | "put" | "reward" | "miss";
const Feedback = React.createContext({
  sound: (_kind: Sound) => {},
  reduced: false,
});
export function useFeedback() {
  return useContext(Feedback);
}
export function FeedbackProvider({
  s,
  children,
}: {
  s: Save;
  children: React.ReactNode;
}) {
  const pop = useAudioPlayer(require("../../assets/pop.wav")),
    put = useAudioPlayer(require("../../assets/put.wav")),
    reward = useAudioPlayer(require("../../assets/reward.wav")),
    miss = useAudioPlayer(require("../../assets/miss.wav"));
  const muted = useRef(s.settings.mute);
  useEffect(() => {
    muted.current = s.settings.mute;
  }, [s.settings.mute]);
  function sound(kind: Sound) {
    if (muted.current) return;
    const player = { pop, put, reward, miss }[kind];
    void player
      .seekTo(0)
      .then(() => {
        if (!muted.current) player.play();
      })
      .catch(() => {});
  }
  const last = useRef(s);
  useEffect(() => {
    const old = last.current;
    if (
      s.lifetime > old.lifetime ||
      (s.crown && !old.crown) ||
      (s.wins !== old.wins && s.wins)
    )
      sound("reward");
    else if (
      s.fighter !== old.fighter &&
      (s.fighter.outfit !== old.fighter.outfit ||
        s.fighter.coat !== old.fighter.coat ||
        s.fighter.crown !== old.fighter.crown)
    )
      sound("put");
    else if (s.train?.pick != null && s.train !== old.train)
      sound(s.train.score > (old.train?.score ?? 0) ? "reward" : "miss");
    last.current = s;
  });
  return (
    <Feedback.Provider value={{ sound, reduced: s.settings.reduced }}>
      {children}
    </Feedback.Provider>
  );
}
export function Pressable({ onPress, style, ...props }: PressableProps) {
  const { sound, reduced } = useFeedback();
  return (
    <Native
      {...props}
      style={(state) => [
        typeof style === "function" ? style(state) : style,
        !reduced && state.pressed && { transform: [{ scale: 0.93 }] },
      ]}
      onPress={(event) => {
        sound("pop");
        onPress?.(event);
      }}
    />
  );
}
export function Bounce({ children }: { children: React.ReactNode }) {
  const { reduced } = useFeedback();
  const scale = React.useState(() => new Animated.Value(reduced ? 1 : 0.9))[0];
  useEffect(() => {
    if (!reduced) {
      const a = Animated.spring(scale, {
        toValue: 1,
        friction: 5,
        tension: 140,
        useNativeDriver: Platform.OS !== "web",
      });
      a.start();
      return () => a.stop();
    }
    scale.setValue(1);
  }, [reduced, scale]);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
  );
}
