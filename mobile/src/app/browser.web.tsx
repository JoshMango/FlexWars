import { useFeedback } from "./feedback";
import React, { useEffect, useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { Button, Label, T, useTheme } from "./ui";
import { temporary } from "../data/storage.web";
export function TemporarySaveWarning() {
  const { gold } = useTheme();
  return temporary ? (
    <T color={gold} style={{ paddingHorizontal: 16 }}>
      Browser storage is blocked. Progress will last only until this page
      closes.
    </T>
  ) : null;
}
export function useWide() {
  return useWindowDimensions().width >= 900;
}
type Prompt = Event & { prompt: () => Promise<void> };
let install: Prompt | undefined;
const notify = () => window.dispatchEvent(new Event("flex-install"));
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  install = event as Prompt;
  notify();
});
window.addEventListener("appinstalled", () => {
  install = undefined;
  notify();
});
export function useBrowserTheme(color: string) {
  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", color);
    document.body.style.backgroundColor = color;
  }, [color]);
}
export function BrowserOptions({ mutedAudio }: { mutedAudio: boolean }) {
  const { u, muted, accent } = useTheme();
  const { sound } = useFeedback();
  const [ready, mark] = useState(false);
  const [canInstall, offer] = useState(!!install);
  const file = location.protocol === "file:";
  const local = !!document.querySelector('link[rel="manifest"]');
  useEffect(() => {
    let active = true;
    if (local && navigator.serviceWorker)
      void navigator.serviceWorker.ready.then(() => {
        if (active) mark(true);
      });
    const onChange = () => offer(!!install);
    window.addEventListener("flex-install", onChange);
    return () => {
      active = false;
      window.removeEventListener("flex-install", onChange);
    };
  }, [local]);
  return (
    <View style={u.card}>
      <Label color={accent}>Web app</Label>
      <T>
        {file
          ? "Portable edition · Works offline"
          : ready
            ? "Ready for offline play"
            : !local
              ? "Browser preview"
              : !window.isSecureContext
                ? "Network play · Keep the server running"
                : "Preparing offline files…"}
      </T>
      {!temporary && (
        <T color={muted}>
          Your guest is saved in this browser. Android app progress stays
          separate.
        </T>
      )}
      <Button
        title={mutedAudio ? "Silent mode is on" : "Test sound"}
        disabled={mutedAudio}
        onPress={() => sound("reward")}
      />
      {canInstall && (
        <Button
          title="Install FlexWars"
          onPress={async () => {
            const current = install;
            install = undefined;
            offer(false);
            await current?.prompt().catch(() => {
              /* The browser can dismiss the install prompt. */
            });
          }}
        />
      )}
    </View>
  );
}
