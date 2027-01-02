import React from "react";
import { Canvas as WebCanvas, useFrame } from "@react-three/fiber";

export { useFrame };
export function Canvas(props: React.ComponentProps<typeof WebCanvas>) {
  return React.createElement(WebCanvas, {
    resize: { debounce: 0 },
    ...props,
  });
}
