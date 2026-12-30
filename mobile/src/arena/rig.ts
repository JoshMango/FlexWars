import { shape, wardrobe, sleeve } from "./wardrobe";
import * as T from "three";
import { coats, colors, Fighter } from "../characters/catalog";
import { Move } from "../game/duel";
const pi = Math.PI;
type Group = T.Group;
export function group(parent: Group, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
// Bake the rigid pieces of each joint into a single vertex-colored mesh.
export function sculpt(parent: Group, unlit = false) {
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [];
  function part(
    shape: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    shape.scale(w, h, d).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z);
    const p = shape.getAttribute("position"),
      n = shape.getAttribute("normal"),
      color = new T.Color(c);
    for (let j = 0; j < (shape.index?.count ?? p.count); j++) {
      const i = shape.index?.getX(j) ?? j;
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      colors.push(color.r, color.g, color.b);
    }
    shape.dispose();
  }
  type Args = [
    string,
    number,
    number,
    number,
    number,
    number,
    number,
    number?,
    number?,
    number?,
  ];
  const ball = (...a: Args) => part(new T.SphereGeometry(1, 16, 10), ...a);
  const box = (...a: Args) => part(new T.BoxGeometry(), ...a);
  const cone = (...a: Args) => part(new T.ConeGeometry(1, 1, 6), ...a);
  const gem = (...a: Args) => part(new T.OctahedronGeometry(1), ...a);
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const mat = unlit
      ? new T.MeshBasicMaterial({ vertexColors: true })
      : new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.57,
          metalness: 0.12,
        });
    const mesh = new T.Mesh(geo, mat);
    parent.add(mesh);
    return mesh;
  }
  return { ball, box, part, gem, cone, finish };
}
export function build(f: Omit<Fighter, "signature" | "name">, light = false) {
  const root = new T.Group(),
    body = group(root),
    head = group(body, 0, 1.54),
    arms = [group(body, -0.58, 0.94), group(body, 0.58, 0.94)];
  const pear = f.body === "pear",
    coat = coats[f.coat],
    ink = "#191331",
    yellow = "#ffe36c",
    steel = "#595287",
    pale = "#c3bcff",
    pink = "#ff317c";
  const b = sculpt(body),
    h = sculpt(head);
  const model = shape(f.form);
  const long = pear ? Math.max(0, model.height - 1) : 0;
  head.scale.setScalar(1 - long * 0.57);
  head.position.y += long * 0.94;
  if (long > 0) {
    for (const i of [-1, 1]) b.ball(ink, i * 0.265, 0.49, 0, 0.166, 0.37, 0.17);
    b.ball(coat, 0, 1.061, 0, 0.409, 0.369, 0.33);
    arms.forEach((g) => {
      g.position.y += long * 0.66;
      g.scale.y = 1 + long;
    });
  }

  if (pear && model.base) {
    b.part(
      new T.CylinderGeometry(0.39, 0.62, 0.81, 20),
      coat,
      0,
      0.69,
      0,
      1,
      1,
      0.86,
    );
    b.part(
      new T.CylinderGeometry(0.61, 0.63, 0.09, 20),
      ink,
      0,
      0.32,
      0,
      1,
      1,
      0.86,
    );
    b.box("#af592d", 0, 0.68, 0.444, 0.045, 0.68, 0.08, 0, -0.215);
    for (let i = 0; i < 3; i++)
      b.ball(ink, 0, 0.47 + i * 0.17, 0.53 - i * 0.035, 0.04, 0.04, 0.04);
    b.ball("#f55d26", 0, 1.04, 0, 0.65, 0.18, 0.58);
    b.ball(coat, 0, 1.13, 0, 0.71, 0.15, 0.62);
    h.ball(coat, 0, 0.08, -0.11, 0.77, 0.73, 0.65);
    h.ball(ink, 0, 0.02, 0.135, 0.725, 0.666, 0.605);
    h.ball("#c2ee42", 0, 0.012, 0.235, 0.666, 0.591, 0.54);
    h.ball("#53351c", 0, 0.76, 0, 0.068, 0.23, 0.07, -0.22);
    h.ball("#51d555", 0.23, 0.88, 0.04, 0.275, 0.115, 0.09, 0.46);
    h.ball("#199449", 0.23, 0.86, 0.115, 0.235, 0.025, 0.025, 0.46);
    h.ball(ink, 0, -0.182, 0.751, 0.073, 0.032, 0.023);
    for (const i of [-1, 1]) {
      h.ball(ink, i * 0.259, 0.002, 0.716, 0.074, 0.122, 0.044);
      h.ball("#ffffff", i * 0.25, 0.046, 0.754, 0.023, 0.029, 0.016);
      h.ball(ink, i * 0.256, 0.15, 0.704, 0.167, 0.047, 0.05, i * 0.4);
      h.ball("#fc9042", i * 0.434, -0.132, 0.629, 0.091, 0.043, 0.031);
      for (let j = 0; j < 2; j++)
        h.ball(
          "#98642b",
          i * (0.38 + j * 0.06),
          -0.065,
          0.67 - j * 0.035,
          0.014,
          0.014,
          0.014,
        );
      b.ball(ink, i * 0.31, 0.17, 0.054, 0.225, 0.204, 0.31);
      b.ball("#6b4e4b", i * 0.31, 0.058, 0.067, 0.227, 0.058, 0.31);
      b.box(
        "#fff3a1",
        i * 0.32,
        0.57,
        0.424,
        0.21,
        0.09,
        0.052,
        i * 0.27,
        -0.1,
        i * 0.53,
      );
    }
  } else if (!pear) {
    b.part(
      new T.CylinderGeometry(0.64, 0.33, 0.84, 6),
      ink,
      0,
      1.24,
      0,
      1,
      1,
      0.76,
    );
    b.gem(steel, 0, 1.43, 0.13, 0.65, 0.55, 0.37);
    b.gem(pale, 0, 1.53, 0.29, 0.45, 0.32, 0.27);
    b.gem(ink, 0, 1.54, 0.4, 0.25, 0.3, 0.2);
    b.gem(pink, 0, 1.54, 0.49, 0.117, 0.19, 0.15);
    b.ball("#a61b5f", 0, 1.74, 0, 0.61, 0.17, 0.54);
    for (let j = 0; j < 3; j++)
      b.box(steel, 0, 0.94 + 0.105 * j, 0.02, 0.71 + j * 0.04, 0.074, 0.56);
    h.part(
      new T.CylinderGeometry(0.49, 0.31, 0.73, 8),
      ink,
      0,
      0.65,
      0,
      1,
      1,
      1.04,
    );
    h.ball(steel, 0, 0.92, -0.045, 0.525, 0.376, 0.51);
    h.gem(pale, 0, 0.959, 0.27, 0.5, 0.325, 0.29);
    h.gem("#353462", 0, 0.764, 0.449, 0.135, 0.54, 0.135);
    for (const i of [-1, 1]) {
      h.box(
        "#ff4898",
        i * 0.2,
        0.678,
        0.415,
        0.377,
        0.084,
        0.092,
        0.28 * i,
        0,
        i * 0.37,
      );
      h.box(
        "#fff0ee",
        i * 0.18,
        0.683,
        0.467,
        0.297,
        0.025,
        0.03,
        0.28 * i,
        0,
        i * 0.37,
      );
      h.gem(steel, i * 0.347, 0.5, 0.25, 0.163, 0.34, 0.197, -i * 0.2);
      h.cone(pale, i * 0.536, 1.086, -0.11, 0.164, 0.9, 0.173, -i * 0.35, 0.24);
      h.cone(
        steel,
        i * 0.664,
        1.335,
        -0.055,
        0.083,
        0.48,
        0.088,
        -i * 0.32,
        0.24,
      );
      b.gem(steel, i * 0.44, 1, 0.015, 0.207, 0.415, 0.389, i * 0.34);
      b.box(ink, i * 0.269, 0.59, 0, 0.292, 0.91, 0.315, i * 0.14);
      b.gem(steel, i * 0.288, 0.56, 0.1, 0.22, 0.415, 0.235);
      b.box(steel, i * 0.327, 0.157, 0.06, 0.385, 0.314, 0.529);
      b.box(pale, i * 0.327, 0.239, 0.271, 0.347, 0.109, 0.17);
    }
  }
  if (pear) wardrobe(b, h, f.form, f.outfit, coat, f.crown, !!f.shades);
  if (f.shades) {
    h.box(yellow, 0, 0.064, 0.801, 0.431, 0.053, 0.044);
    for (const i of [-1, 1]) {
      h.ball(yellow, 0.25 * i, 0.012, 0.769, 0.257, 0.18, 0.071, i * 0.17);
      h.ball(ink, 0.25 * i, 0.012, 0.792, 0.232, 0.156, 0.067, i * 0.17);
      h.box("#a0eaff", 0.25 * i, 0.051, 0.861, 0.041, 0.161, 0.013, -0.54);
      h.box(
        "#a0eaff",
        0.25 * i + 0.071,
        0.061,
        0.859,
        0.024,
        0.115,
        0.012,
        -0.54,
      );
    }
  }
  if (f.crown) {
    h.part(
      new T.CylinderGeometry(0.43, 0.375, 0.2, 10),
      yellow,
      0,
      0.571,
      0.205,
    );
    for (let j = -2; j <= 2; j++)
      h.cone(
        yellow,
        0.176 * j,
        0.778,
        0.569 - 0.042 * j * j,
        0.119,
        j ? 0.303 : 0.415,
        0.092,
        -j * 0.18,
      );
    h.gem(pink, 0, 0.636, 0.653, 0.069, 0.088, 0.052);
  }
  b.finish();
  h.finish();
  arms.forEach((g, j) => {
    const i = j * 2 - 1;
    if (!pear) g.position.set(i * 0.633, 1.498, 0);
    const a = sculpt(g);
    if (pear && model.base) {
      a.ball(coat, i * 0.039, -0.117, 0.061, 0.226, 0.298, 0.253, i * 0.23);
      a.ball("#984420", i * 0.093, -0.226, 0.248, 0.236, 0.179, 0.213);
      a.ball(ink, i * 0.107, -0.187, 0.422, 0.241, 0.239, 0.248);
      a.ball("#493853", i * 0.107, -0.165, 0.52, 0.202, 0.187, 0.181);
      a.ball(ink, -i * 0.042, -0.229, 0.552, 0.115, 0.12, 0.117);
      a.box(yellow, i * 0.1, -0.125, 0.699, 0.183, 0.042, 0.025);
    } else if (!pear) {
      a.box(ink, 0, -0.32, 0, 0.27, 0.737, 0.283, i * 0.08);
      a.gem(steel, i * 0.058, 0.047, 0, 0.393, 0.421, 0.479, -i * 0.385);
      a.gem(pale, i * 0.095, 0.163, 0, 0.382, 0.238, 0.441, -i * 0.385);
      a.gem(pink, i * 0.087, 0.017, 0.404, 0.166, 0.054, 0.071, -i * 0.385);
      a.part(
        new T.CylinderGeometry(0.224, 0.177, 0.397, 6),
        steel,
        i * 0.03,
        -0.466,
        0.092,
        1,
        1,
        1,
        0,
        -0.34,
      );
      a.ball(ink, i * 0.034, -0.706, 0.22, 0.191, 0.199, 0.216);
      a.box(pink, i * 0.034, -0.611, 0.256, 0.335, 0.054, 0.24);
    }
    if (pear) sleeve(a, i, f.outfit, model.base, coat, model.skin);
    a.finish();
  });
  const tail = group(body, 0.1, 1.742, -0.23);
  if (!pear) {
    const t = sculpt(tail);
    t.ball("#ec236c", 0.564, 0.022, -0.13, 0.804, 0.124, 0.133, 0.193);
    t.gem(pink, 1.278, 0.123, -0.19, 0.584, 0.134, 0.123, -0.219);
    t.gem("#9c1a65", 0.807, -0.195, -0.267, 0.778, 0.14, 0.094, -0.24);
    t.finish();
  }
  const shadow = sculpt(root, true);
  shadow.ball(light ? "#569b96" : "#211633", 0, 0.01, 0, 0.88, 0.018, 0.53);
  shadow.finish();
  const fx = group(root, 0, 1, 0.5),
    aura = sculpt(fx, true);
  const color = colors[f.color];
  for (let i = 0; i < 18; i++) {
    const angle = (i * pi) / 9;
    aura.gem(
      i % 3 ? color : "#fff9e8",
      Math.sin(angle) * 1.01,
      Math.cos(angle) * 1.01,
      0,
      0.043,
      i % 2 ? 0.22 : 0.51,
      0.048,
      -angle,
    );
  }
  aura.part(new T.TorusGeometry(0.8, 0.039, 5, 32), color, 0, 0, 0);
  aura.finish();
  const spell = group(root, 0, 1, 0),
    cast = sculpt(spell, true);
  for (let i = 0; i < 12; i++) {
    const angle = (i * pi) / 6;
    cast.gem(
      i % 2 ? color : "white",
      Math.sin(angle) * 0.97,
      0,
      Math.cos(angle) * 0.97,
      0.052,
      f.effect === "Tempest" ? 0.85 : 0.34,
      0.048,
      f.effect === "Tempest" ? -0.113 : angle,
    );
  }

  for (let j = 0; j < 14; j++) {
    const angle = j * 2.4,
      r = 0.67 + (j % 3) * 0.25,
      y = (j % 5) * 0.32 - 0.64;
    const x = Math.cos(angle) * r,
      z = Math.sin(angle) * r;
    if (f.effect === "Nova") {
      cast.ball(color, x, y, z, 0.118, 0.118, 0.118);
      cast.ball("#fff7dd", x - 0.032, y + 0.04, z + 0.095, 0.037, 0.037, 0.037);
    } else
      cast.part(
        new T.TorusGeometry(0.12, 0.017, 4, 12),
        j % 2 ? color : "#fff7dd",
        x,
        y,
        z,
      );
  }
  cast.finish();

  const comet = group(root),
    trail = sculpt(comet, true);
  const nova = f.effect === "Nova";
  for (let j = 0; j < 8; j++) {
    const size = 0.32 - j * 0.033;
    const y = Math.sin(j * 2.2) * 0.11,
      z = Math.cos(j * 2.2) * 0.11;
    trail.ball(j % 3 ? color : "#fffce7", -j * 0.185, y, z, size, size, size);
    if (j % 2 === 0)
      trail.part(
        new T.TorusGeometry(size + 0.19, 0.025, 4, 16),
        color,
        -j * 0.185,
        y,
        z,
        1,
        1,
        1,
        0,
        0,
        pi / 2,
      );
  }
  trail.finish();
  function fire(t: number, side: number, spread: number, active: boolean) {
    comet.visible = active && t > 0.47 && t < 0.83;
    if (!comet.visible) return;
    const v = Math.min(1, (t - 0.47) / 0.27);
    const rise = Math.sin(v * pi);
    comet.rotation.y = side === 1 ? 0 : pi;
    comet.rotation.x = t * 14;
    comet.position.set(
      side * v * spread * 2,
      1.32 + (1 - v) * 0.52 + rise * (nova ? 0.35 : 1.22),
      0.28 + rise * 0.46,
    );
    comet.scale.setScalar(Math.min(1, (t - 0.47) * 15, (0.83 - t) * 13));
  }
  const guard = group(root, 0, 1, 0.85),
    wall = sculpt(guard, true);
  wall.part(new T.TorusGeometry(0.88, 0.056, 5, 6), "#5afaff", 0, 0, 0);
  wall.part(new T.TorusGeometry(0.75, 0.021, 4, 6), "#fffcc9", 0, 0, 0);
  wall.finish();
  function pose(
    time: number,
    side: number,
    move: Move | undefined,
    t: number,
    damage: number,
    win: boolean,
    dead: boolean,
    focus: number,
    counter: boolean,
  ) {
    const pulse = Math.sin(time * 3.6 + side),
      attack = move === "basic",
      skill = move === "skill",
      ult = move === "ultimate",
      swing = Math.sin(pi * t);
    const jab = attack ? Math.pow(swing, 4) : 0;
    const lift = ult ? swing : 0;

    const bounce = Math.max(0, pulse),
      stretch =
        1 +
        0.043 * pulse +
        lift * 0.11 -
        damage * 0.16 -
        (skill ? 0.07 * swing : 0);
    body.scale.set(
      (1 - long * 0.37) / Math.sqrt(stretch),
      model.height * stretch,
      1 / Math.sqrt(stretch),
    );
    body.rotation.y = dead
      ? 0
      : 0.08 * Math.sin(time * 2 + side) +
        side * (swing * 0.24 - jab * 0.71) +
        (ult ? side * 2 * pi * Math.min(1, Math.max(0, (t - 0.08) * 2.5)) : 0);
    body.position.x = dead
      ? 0
      : 0.047 * Math.sin(time * 3 + side) - side * damage * 0.22;
    body.position.y = dead
      ? -0.14
      : bounce * bounce * 0.097 +
        lift * 0.56 +
        (win ? Math.abs(pulse) * 0.19 : 0);
    body.rotation.z = dead ? side * 1.13 : side * (damage * 0.34 - jab * 0.21);
    head.rotation.z = win
      ? 0.12 * pulse
      : side * (0.04 + 0.068 * pulse) + damage * 0.18;
    head.rotation.x = dead ? 0.33 : pulse * 0.055 - lift * 0.41;
    tail.rotation.z = 0.22 * pulse;
    root.rotation.y = side * (1 - focus) * 0.56;
    arms.forEach((arm, j) => {
      const front = j === (side === 1 ? 1 : 0);
      arm.rotation.x =
        -0.16 -
        0.18 * Math.sin(time * 3.6 + j * 1.1) -
        (front ? jab * 1.37 : 0) -
        (skill ? 1.39 : 0) -
        (win || ult ? (pear ? 1.64 : 2.6) : 0);
      arm.rotation.z =
        (j * 2 - 1) *
        (0.19 + 0.09 * pulse + (win || ult ? 0.72 : 0) - (skill ? 0.65 : 0));
      arm.position.z = front ? jab * 0.5 : 0;
    });
    fx.visible = damage > 0 || counter;
    fx.scale.setScalar(counter ? 1 : damage);
    fx.rotation.z = time * 3;
    fx.position.y = 1.29;
    spell.visible = ult;
    spell.position.y = f.effect === "Tempest" ? 4 - 4 * t : 1.3;
    spell.scale.setScalar(0.7 + lift * 0.68 + Math.max(0, t - 0.58) * 2.6);
    spell.rotation.y = time * 6;
    spell.rotation.z = lift * 0.56;
    guard.visible = skill;
    guard.rotation.z = time * 0.55;
  }
  // Keep the shadow on the pad while Pip springs up and waves.
  function greet(weight: number, time: number, jump: number) {
    body.position.y += jump;
    body.rotation.z += weight * 0.08 * Math.sin(time * 2);
    head.rotation.z += weight * 0.1;
    arms[1].rotation.z += weight * (1.96 + 0.38 * Math.sin(time * 6));
    arms[1].rotation.x -= weight * 0.32;
    arms[0].rotation.z -= weight * 0.56;
  }
  return { root, pose, fire, greet };
}
