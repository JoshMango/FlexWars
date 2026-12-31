import React, { useState } from "react";
import { PanResponder, View, StyleSheet } from "react-native";
import { Pressable } from "../app/feedback";
import { T, useTheme } from "../app/ui";
function makeOrbit() {
  const view = { current: { yaw: 0, pitch: 0 } };

  let start = { yaw: 0, pitch: 0 };
  const gesture = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      start = { ...view.current };
    },
    onPanResponderMove: (_, g) => {
      view.current = {
        yaw: start.yaw - g.dx * 0.012,
        pitch: Math.min(2.8, Math.max(-1.1, start.pitch + g.dy * 0.012)),
      };
    },
  });
  return {
    view,
    gesture,
    reset: () => {
      view.current = { yaw: 0, pitch: 0 };
    },
  };
}
export function useOrbit() {
  return useState(makeOrbit)[0];
}
export function OrbitPad({
  orbit,
  compact = false,
}: {
  compact?: boolean;
  orbit: ReturnType<typeof useOrbit>;
}) {
  const { panel, accent } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <View
        accessibilityLabel="Drag to orbit"
        style={{ ...StyleSheet.absoluteFill, ...{ touchAction: "none" } }}
        {...orbit.gesture.panHandlers}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Reset camera"
        style={{
          position: "absolute",
          bottom: 0,
          right: 10,
          minHeight: 44,
          justifyContent: "center",
        }}
        onPress={orbit.reset}
      >
        <T
          size={13}
          color={accent}
          style={{
            backgroundColor: panel,
            paddingVertical: 5,
            paddingHorizontal: 10,
            borderRadius: 20,
          }}
        >
          {compact ? "↻" : "↻ Drag to rotate"}
        </T>
      </Pressable>
    </View>
  );
}
