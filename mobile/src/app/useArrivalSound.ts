import { useAudioPlayer } from "expo-audio";
import { useLayoutEffect } from "react";

export function useArrivalSound(
  step: number,
  mute: boolean,
  practice: boolean,
) {
  const splash = useAudioPlayer(require("../../assets/splash.wav"));
  const swoop = useAudioPlayer(require("../../assets/swoop.wav"));
  // Pause before Expo releases native players in its passive unmount effect.
  useLayoutEffect(() => {
    if (mute || practice) return;
    const cue = step < 0 ? splash : swoop;
    let active = true;
    void cue
      .seekTo(0)
      .then(() => {
        if (active) cue.play();
      })
      .catch(() => {});
    return () => {
      active = false;
      cue.pause();
    };
  }, [step, mute, practice, splash, swoop]);
}
