import { useAudioPlayer } from "expo-audio";
import { useLayoutEffect, useState } from "react";
import { Shot } from "./Arena";
import { Round, Move } from "../game/duel";
import { Save } from "../data/profile";
export type Cue = {
  move: Move;
  actor: number;
  counter?: boolean;
  round?: number;
};
export function cues(log: Round[]): Cue[] {
  return log.flatMap((r) =>
    r.actions.map((move, actor) => ({
      move,
      actor,
      round: r.round,
      counter: !!r.hits[1 - actor].counter,
    })),
  );
}
export function usePlayback(settings: Save["settings"], opening?: Round[]) {
  const basic = useAudioPlayer(require("../../assets/basic.wav")),
    skill = useAudioPlayer(require("../../assets/skill.wav")),
    ultimate = useAudioPlayer(require("../../assets/ultimate.wav")),
    counter = useAudioPlayer(require("../../assets/counter.wav"));
  const [sequence, set] = useState<(Shot & Cue)[]>(() =>
    opening ? timeline(cues(opening), settings) : [],
  );
  const shot = sequence[0];
  const { mute } = settings;
  // Pause before Expo releases native players in its passive unmount effect.
  useLayoutEffect(() => {
    const cue = shot;
    if (!cue) return;
    const length = cue.length;
    let cancelled = false;
    const sound = cue.counter ? counter : { basic, skill, ultimate }[cue.move];
    const hit = setTimeout(() => {
      if (!mute)
        void sound
          .seekTo(0)
          .then(() => {
            if (!cancelled) sound.play();
          })
          .catch(() => {});
    }, length * 0.62);
    const done = setTimeout(() => set((rest) => rest.slice(1)), length);
    return () => {
      cancelled = true;
      clearTimeout(hit);
      clearTimeout(done);
      sound.pause();
    };
  }, [shot, mute, basic, skill, ultimate, counter]);
  function play(list: Cue[]) {
    set(timeline(list, settings));
  }
  return { shot, busy: !!shot, play, skip: () => set([]) };
}
function timeline(list: Cue[], { fast, reduced }: Save["settings"]) {
  if (reduced) return [];
  let start = Date.now();
  return list.map((cue) => {
    const length = (cue.move === "ultimate" ? 1950 : 1130) / (fast ? 2 : 1);
    const frame = { ...cue, length, start };
    start += length;
    return frame;
  });
}
