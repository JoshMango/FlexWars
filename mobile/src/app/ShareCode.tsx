import React, { useState } from "react";
import { Platform, Share, TextInput, View } from "react-native";
import { Button, T, useTheme } from "./ui";
export function ShareCode({
  code,
  reply = false,
}: {
  code: string;
  reply?: boolean;
}) {
  const { u, panel, muted } = useTheme();
  const [hint, set] = useState("");
  async function share() {
    try {
      if (Platform.OS === "web" && !navigator.share) {
        await navigator.clipboard.writeText(code);
        set("Code copied");
      } else if (Platform.OS === "web") await navigator.share({ text: code });
      else await Share.share({ message: code });
    } catch {
      set("Select the code above to copy it manually.");
    }
  }
  return (
    <View style={{ gap: 8 }}>
      <TextInput
        accessibilityLabel={reply ? "Return code" : "Defense code"}
        style={u.field}
        value={code}
        editable={false}
        selectTextOnFocus
      />
      <Button
        title={reply ? "Share result code" : "Share saved code"}
        icon="link"
        color={panel}
        onPress={() => void share()}
      />
      {!!hint && <T color={muted}>{hint}</T>}
    </View>
  );
}
