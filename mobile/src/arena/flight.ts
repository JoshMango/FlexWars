import * as T from "three";
import { group, sculpt, build } from "./rig";

// The view frame is in screen pixels, leaving space for the interactive overlay.
export type TourFrame = {
  step: number;
  entrance: number;
  x: number;
  y: number;
  w: number;
  h: number;
};
type Rig = ReturnType<typeof build>;
const pi = Math.PI;
const mix = T.MathUtils.lerp;

function props(light: boolean) {
  const root = new T.Group();
  const pad = group(root),
    disk = sculpt(pad, true);
  for (const [radius, y, h, c] of [
    [1.53, -0.23, 0.16, "#146388"],
    [1.64, -0.13, 0.13, "#24bfba"],
    [1.66, -0.06, 0.073, "#fffdda"],
    [1.59, -0.028, 0.046, light ? "#99e6d4" : "#685399"],
  ] as const)
    disk.part(new T.CylinderGeometry(radius, radius - 0.04, h, 56), c, 0, y, 0);
  for (const r of [1.35, 1.45])
    disk.part(
      new T.TorusGeometry(r, 0.014, 5, 56),
      "#efffff",
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      pi / 2,
    );
  disk.finish();
  // Model the five-point candies with rounded bevels and lit edges.
  const star = new T.Shape();
  for (let j = 0; j < 10; j++) {
    const r = j % 2 ? 0.56 : 1,
      a = (j * pi) / 5;
    if (!j) star.moveTo(0, 1);
    else star.lineTo(Math.sin(a) * r, Math.cos(a) * r);
  }
  star.closePath();
  const stars = Array.from({ length: 5 }, (_, i) => {
    const g = group(root),
      s = sculpt(g);
    s.part(
      new T.ExtrudeGeometry(star, {
        depth: 0.26,
        bevelSegments: 3,
        bevelThickness: 0.14,
        bevelSize: 0.12,
      }),
      i === 3 ? "#ff7297" : "#ffcc2e",
      0,
      0,
      0,
    );
    s.ball("#fffbd7", -0.22, 0.27, 0.41, 0.1, 0.15, 0.06, -0.5);
    s.finish();
    return g;
  });
  // One draw for the drifting bubbles. Tint only the rim and reflected sky.
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 18, 12),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 v;
    void main(){v=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;
    void main(){
      vec3 n=normalize(v);
      float rim=pow(1.-max(0.,n.z),1.5);
      float gleam=smoothstep(.965,.994,dot(n,normalize(vec3(-.45,.6,.65))))+
        smoothstep(.992,.998,dot(n,normalize(vec3(-.15,.76,.65))));
      vec3 tint=mix(vec3(.96,.55,.94),vec3(.41,1.,.96),smoothstep(-.65,.65,n.y));
      gl_FragColor=vec4(mix(tint,vec3(1.),min(1.,gleam+rim)),.08+.87*rim+gleam);
    }`,
    }),
    32,
  );
  bubbles.frustumCulled = false;
  root.add(bubbles);
  return { root, pad, stars, bubbles };
}
export function flight(light: boolean) {
  const { root, pad, stars, bubbles } = props(light);
  const transform = new T.Object3D();
  let entrance = -1,
    step = -99,
    start = 0;
  const initial = {
    alt: 0,
    solo: 0,
    bearing: 0,
    x: 0.5,
    y: 0.5,
    span: 8,
    spread: 1.5,
  };
  let from = initial,
    current = initial;
  function frame(
    cam: T.PerspectiveCamera,
    width: number,
    height: number,
    view: TourFrame,
    time: number,
    still: boolean,
    left: Rig,
    right: Rig,
    platform: T.Group,
    tall: boolean,
    focus: number,
    actor: number,
    impact: number,
    shot: boolean,
  ) {
    const title = view.step === -1,
      learn = view.step >= 1 && view.step <= 4,
      win = view.step === 6;
    const solo = title || learn || win;
    const h = Math.max(1, view.h),
      w = Math.max(1, view.w);
    const target = {
      alt: title ? 10 : learn ? 5.5 : win ? 3 : 0,
      solo: solo ? 1 : 0,
      bearing: title
        ? -0.16
        : learn
          ? [0.46, -0.45, 0.39, -0.32][view.step - 1]
          : win
            ? 0.28
            : 0,
      x: view.x / width,
      y: view.y / height,
      span:
        height *
        Math.max(
          (solo ? (tall ? 4.9 : 4.32) : 4.65) / h,
          (solo ? 3.95 : 5.88) / w,
        ),
      spread: Math.min(2.3, Math.max(1.46, (w / h) * 1.15)),
    };
    if (step !== view.step || entrance !== view.entrance) {
      entrance = view.entrance;
      from =
        step === -99
          ? {
              ...target,
              bearing: target.bearing - 1.05,
              span: target.span * 1.52,
              alt: target.alt + 1,
            }
          : current;
      step = view.step;
      start = time;
    }
    const p = still
      ? 1
      : Math.min(1, (time - start) / (title ? 0.83 : learn ? 0.66 : 0.78));
    const swing = Math.sin(pi * p) ** 2;
    const t = p * p * (3 - 2 * p);
    current = {
      alt: mix(from.alt, target.alt, t),
      solo: mix(from.solo, target.solo, t),
      bearing: mix(from.bearing, target.bearing, t),
      x: mix(from.x, target.x, t),
      y: mix(from.y, target.y, t),
      span: mix(from.span, target.span, t),
      spread: mix(from.spread, target.spread, t),
    };
    const { alt, solo: one, span, spread } = current;
    const yaw =
      current.bearing +
      swing * (learn ? 0.37 : -0.52) +
      (still ? 0 : Math.sin(time * 0.8) * one * 0.1);
    const jump =
      one * (still ? 0 : 0.09 * Math.sin(time * 3) + 0.09) + swing * 0.61;
    const aim = alt + (tall ? 1.77 : 1.48) + one * 0.07;
    const track = (actor ? 1 : -1) * spread * focus;
    cam.fov =
      (2 *
        Math.atan(
          mix(span, Math.max((4.45 * height) / h, (3.9 * height) / w), focus) /
            17,
        ) *
        180) /
      pi;
    cam.setViewOffset(
      width,
      height,
      width * (0.5 - current.x),
      height * (0.5 - current.y),
      width,
      height,
    );
    cam.position.set(
      track + Math.sin(yaw) * 8.3,
      aim + 1.64 + swing * 2.25 - focus * 0.95 + impact * 0.11,
      Math.cos(yaw) * 8.3,
    );
    cam.lookAt(track, aim, 0);
    cam.rotateZ(swing * (learn ? 0.085 : -0.09));
    platform.visible = alt < 4.7;
    pad.visible = alt > 0.08;
    pad.position.y = alt;
    pad.scale.setScalar(0.55 + 0.45 * one);
    if (!shot) {
      left.root.position.set(-spread * (1 - one), alt, 0);
      left.root.rotation.y =
        mix(0.56, yaw + 0.15 * Math.sin(time * 1.8), one) +
        (title ? 2 * pi * (1 - t) : 0);
      left.greet(one, time, jump);
      right.root.position.set(spread + one * 1.8, 0, 0);
      right.root.visible = one < 0.8;
    } else right.root.visible = true;
    // A streamer of bubbles rushes past the lens as the camera changes floors.
    bubbles.visible = one > 0.01 || swing > 0.01;
    if (bubbles.visible) {
      const axis = (span * width) / height;
      for (let i = 0; i < bubbles.count; i++) {
        const speed = 0.038 + (i % 5) * 0.008;
        const y = ((i * 0.466 + time * speed + alt * 0.068) % 1.22) - 0.61;
        const x = (i % 2 === 0 ? 1 : -1) * (0.245 + ((i * 13) % 19) * 0.016);
        const z = (i % 6) - 3;
        const dx = x * axis;
        transform.position.set(
          dx * Math.cos(yaw) + z * Math.sin(yaw),
          aim + y * span,
          z * Math.cos(yaw) - dx * Math.sin(yaw),
        );
        const r = (0.046 + 0.017 * (i % 11)) * (one + swing * 1.44);
        transform.scale.setScalar(r);
        transform.updateMatrix();
        bubbles.setMatrixAt(i, transform.matrix);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    }
    stars.forEach((s, i) => {
      const a = time * 0.62 + i * pi * 0.4;
      const amount = learn && i < view.step - 1 ? 1.3 : 1;
      const x = [-1.43, 1.34, -1.24, 1.58, 0.98][i] + 0.1 * Math.sin(a * 2);
      const y = [0.52, 0.72, -0.66, -0.36, 1.27][i] + 0.13 * Math.cos(a * 3);
      s.visible = one > 0.02;
      s.position.set(
        x * Math.cos(yaw),
        aim + y,
        -x * Math.sin(yaw) + 0.4 * Math.cos(a),
      );
      s.scale.setScalar(
        (i === 0 || i === 3 ? 0.225 : 0.137) *
          one *
          amount *
          (1 + 0.75 * swing),
      );
      s.rotation.set(
        0.15 * Math.cos(a),
        0.55 * Math.sin(a * 2) + swing * pi,
        0.42 * Math.sin(a * 1.6),
      );
    });
  }
  return { root, frame };
}
