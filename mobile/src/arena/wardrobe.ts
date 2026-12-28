import * as T from "three";
import { collection, forms, Form, Outfit } from "../characters/closet";
import type { sculpt } from "./rig";
type Brush = ReturnType<typeof sculpt>;
const ink = "#231b42",
  cream = "#fff8e1";
const item = (id?: number) => (id === undefined ? null : collection[id]);
export function shape(form: Form = "Pip") {
  const n = forms.indexOf(form);
  const height = n < 3 ? 1 : n < 5 ? 1.06 : n < 7 ? 1.16 : 1.29;
  return {
    n,
    height,
    girl: n === 1 || [3, 5, 7].includes(n),
    animal: n === 2,
    base: n === 0,
    skin:
      n === 2
        ? "#fff1db"
        : n === 3 || n === 6
          ? "#b9694c"
          : n === 5 || n === 8
            ? "#df9569"
            : "#ffd5b3",
  };
}
export function wardrobe(
  b: Brush,
  h: Brush,
  form: Form | undefined,
  o: Outfit = {},
  coat: string,
  crown = false,
  shades = false,
) {
  const { girl, animal, base, skin } = shape(form);
  const top = item(o.Torso),
    boots = item(o.Legs),
    hat = crown ? null : item(o.Head),
    face = shades ? null : item(o.Face);
  const hair = collection.find((c) => c.form === form)?.hair ?? "#773854";
  if (!base) {
    h.ball(skin, 0, 0.035, 0.08, 0.74, 0.675, 0.7);
    if (!animal) {
      h.ball(hair, 0, 0.19, -0.12, 0.785, 0.702, 0.708);
      for (let j = -2; j <= 2; j++)
        h.ball(
          hair,
          j * 0.259,
          0.47 - Math.abs(j) * 0.027,
          0.55 - 0.054 * j * j,
          0.223,
          0.24 + ((j + 2) % 3) * 0.055,
          0.168,
          -0.52,
        );
      h.ball(hair, 0.08, 0.77, 0, 0.12, 0.27, 0.094, -0.65);
    } else {
      h.ball(cream, 0, -0.15, 0.726, 0.238, 0.131, 0.116);
      h.ball("#633863", 0, -0.114, 0.842, 0.064, 0.046, 0.028);
      b.ball(cream, 0, 0.59, -0.5, 0.29, 0.29, 0.29);
    }
    h.ball(ink, 0, -0.217, animal ? 0.839 : 0.738, 0.062, 0.04, 0.024);
    for (const i of [-1, 1]) {
      if (animal) {
        h.ball(hair, i * 0.44, 0.634, 0, 0.235, 0.414, 0.19, -i * 0.43);
        h.ball(
          "#ff9eb6",
          i * 0.44,
          0.659,
          0.089,
          0.14,
          0.278,
          0.116,
          -i * 0.43,
        );
      } else {
        h.ball(skin, i * 0.696, 0, 0.077, 0.126, 0.163, 0.13);
        h.ball(hair, i * 0.637, 0.21, 0.27, 0.133, 0.34, 0.179, i * 0.06);
        if (girl) {
          h.ball(hair, i * 0.68, 0.24, -0.258, 0.312, 0.34, 0.31);
          h.ball(hair, i * 0.75, -0.159, -0.289, 0.24, 0.45, 0.234, i * 0.24);
          h.ball(coat, i * 0.741, 0.31, 0.034, 0.096, 0.096, 0.08);
        }
      }
      h.ball(ink, i * 0.28, 0.024, 0.726, 0.108, 0.16, 0.061);
      h.ball("#834777", i * 0.28, -0.044, 0.765, 0.078, 0.066, 0.03);
      h.ball("white", i * 0.251, 0.078, 0.787, 0.039, 0.047, 0.02);
      h.ball("#ff8497", i * 0.45, -0.111, 0.627, 0.113, 0.052, 0.06, i * 0.14);
      if (!animal)
        h.ball(hair, i * 0.284, 0.233, 0.696, 0.137, 0.033, 0.04, i * 0.2);
    }
    if (!top) {
      b.ball(coat, 0, 0.76, 0, 0.48, 0.485, 0.38);
      b.ball(cream, 0, 0.942, 0.245, 0.325, 0.142, 0.165);
      b.gem(ink, 0, 0.823, 0.396, 0.085, 0.102, 0.037);
    }
  }
  if (top) {
    const skirt = [0, 3, 5, 7].includes(o.Torso!);
    b.part(
      new T.CylinderGeometry(0.47, skirt ? 0.77 : 0.66, 0.79, 24),
      top.main,
      0,
      0.7,
      0,
      1,
      1,
      0.91,
    );
    b.part(
      new T.CylinderGeometry(
        skirt ? 0.77 : 0.665,
        skirt ? 0.786 : 0.675,
        0.097,
        24,
      ),
      top.trim,
      0,
      0.322,
      0,
      1,
      1,
      0.918,
    );
    b.ball(top.trim, 0, 1.014, 0, 0.68, 0.159, 0.641);
    b.ball(ink, 0, 0.764, 0.552, 0.173, 0.173, 0.072);
    b.gem(top.trim, 0, 0.766, 0.628, 0.12, 0.151, 0.05);
    for (const i of [-1, 1])
      b.ball(top.trim, 0.29 * i, 0.564, 0.523, 0.119, 0.046, 0.034, i * 0.38);
  }
  for (const i of [-1, 1]) {
    if (!base) b.ball(ink, i * 0.267, 0.339, 0, 0.195, 0.283, 0.207);
    if (boots || !base) {
      const x = i * (base ? 0.31 : 0.275);
      b.ball(boots?.main ?? ink, x, 0.17, 0.082, 0.262, 0.219, 0.371);
      b.ball(boots?.trim ?? cream, x, 0.061, 0.091, 0.268, 0.067, 0.375);
      if (boots) {
        b.ball(boots.trim, x, 0.269, 0.139, 0.264, 0.076, 0.27);
        b.ball(boots.trim, x, 0.191, 0.435, 0.096, 0.055, 0.029);
      }
    }
  }
  if (hat) {
    const { main, trim } = hat;
    switch (o.Head) {
      case 0:
      case 5:
        for (const i of [-1, 1])
          h.ball(
            main,
            0.19 + i * 0.233,
            0.703,
            0.463,
            0.273,
            0.216,
            0.124,
            i * 0.34,
          );
        h.ball(trim, 0.19, 0.697, 0.539, 0.14, 0.14, 0.099);
        break;
      case 1:
      case 7:
        h.part(
          new T.TorusGeometry(0.602, 0.049, 8, 36),
          trim,
          0,
          1.038,
          0,
          1,
          1,
          1,
          0.16,
          1.57,
        );
        h.gem(main, 0, 0.947, 0.637, 0.144, 0.191, 0.08);
        break;
      case 2:
        h.ball(main, 0, 0.556, 0.011, 0.807, 0.464, 0.788);
        h.ball(trim, 0, 0.496, 0.676, 0.712, 0.072, 0.453);
        h.gem(cream, 0, 0.749, 0.76, 0.14, 0.133, 0.087);
        break;
      case 3:
        for (let j = 0; j < 6; j++)
          h.ball(
            trim,
            -0.434 + 0.185 * Math.cos(j * 1.047),
            0.573 + 0.185 * Math.sin(j * 1.047),
            0.576,
            0.141,
            0.141,
            0.1,
          );
        h.ball(main, -0.434, 0.573, 0.704, 0.151, 0.151, 0.112);
        break;
      case 4:
        for (const i of [-1, 1]) {
          h.ball(trim, i * 0.76, 0.092, 0.121, 0.184, 0.31, 0.251);
          h.ball(main, i * 0.871, 0.092, 0.149, 0.12, 0.22, 0.187);
        }
        break;
      case 6:
        for (const i of [-1, 1]) {
          h.cone(main, i * 0.56, 0.702, 0, 0.233, 0.723, 0.24, -i * 0.48);
          h.ball(trim, i * 0.491, 0.56, 0.02, 0.243, 0.107, 0.234, -i * 0.48);
        }
    }
  }
  if (face) {
    const { main, trim } = face;
    if (o.Face === 3 || o.Face === 1) {
      for (const i of [-1, 1])
        for (let j = 0; j < 3; j++)
          h.gem(
            main,
            i * (0.35 + 0.068 * j),
            -0.102 + (j % 2) * 0.07,
            0.762 - 0.039 * j,
            0.041,
            0.051,
            0.03,
          );
    } else if (o.Face === 4 || o.Face === 6) {
      h.ball(main, 0, 0.023, 0.737, 0.67, 0.181, 0.114);
      h.box(trim, 0, 0.038, 0.851, 0.899, 0.047, 0.021);
    } else {
      h.box(main, 0, 0.027, 0.802, 0.151, 0.047, 0.036);
      for (const i of [-1, 1]) {
        h.part(
          new T.TorusGeometry(0.214, 0.036, 6, o.Face === 7 ? 6 : 24),
          main,
          i * 0.278,
          0.022,
          0.8,
        );
        h.ball(trim, i * 0.415, 0.153, 0.847, 0.052, 0.053, 0.026);
      }
    }
  }
}
export function sleeve(
  a: Brush,
  i: number,
  o: Outfit = {},
  base: boolean,
  coat: string,
  skin: string,
) {
  const gloves = item(o.Arms),
    pads = item(o.Shoulders);
  if (!base) {
    a.ball(coat, 0, -0.128, 0.024, 0.211, 0.255, 0.209);
    a.ball(skin, 0, -0.358, 0.144, 0.185, 0.218, 0.201);
    a.ball(skin, -i * 0.14, -0.339, 0.216, 0.098, 0.107, 0.104);
  }
  if (gloves) {
    const y = base ? -0.184 : -0.35,
      z = base ? 0.427 : 0.165;
    a.ball(gloves.main, i * 0.072, y, z, 0.296, 0.281, 0.303);
    a.ball(gloves.trim, i * 0.072, y + 0.16, z, 0.271, 0.094, 0.272);
    a.gem(gloves.trim, i * 0.083, y, z + 0.305, 0.109, 0.122, 0.048);
  }
  if (pads) {
    const wing = [1, 4, 5, 6, 7].includes(o.Shoulders!);
    a.ball(pads.main, i * 0.102, 0.03, 0.025, 0.303, 0.204, 0.315);
    for (let j = 0; j < 3; j++)
      a.ball(
        j === 1 ? pads.main : pads.trim,
        i * (0.283 + 0.085 * j),
        0.13 - j * 0.082,
        -0.039,
        0.111,
        wing ? 0.361 - 0.054 * j : 0.143,
        0.14,
        -i * (0.5 + j * 0.32),
      );
    a.gem(pads.trim, i * 0.134, 0.051, 0.337, 0.099, 0.111, 0.043);
  }
}
