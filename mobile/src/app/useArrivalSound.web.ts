import { Asset } from "expo-asset";
import { useEffect } from "react";

export function useArrivalSound(
  step: number,
  mute: boolean,
  practice: boolean,
) {
  useEffect(() => {
    if (mute || practice) return;
    const src =
      step < 0
        ? require("../../assets/splash.wav")
        : require("../../assets/swoop.wav");
    const clip = new Audio(Asset.fromModule(src).uri);
    // Browsers may require a gesture. Let the first tap release the logo pops.
    let active = true;
    const retry = () => {
      void clip.play().catch(() => {});
      remove();
    };
    function remove() {
      window.removeEventListener("pointerdown", retry);
      window.removeEventListener("keydown", retry);
    }
    void clip.play().catch(() => {
      if (!active || step !== -1) return;
      window.addEventListener("pointerdown", retry);
      window.addEventListener("keydown", retry);
    });
    return () => {
      active = false;
      remove();
      clip.pause();
    };
  }, [step, mute, practice]);
}
