import { flight, TourFrame } from "./flight";
import { Cloudscape } from "./Cloudscape";
import { Daybreak } from "./Daybreak";
import React, { useMemo, useEffect, useState } from "react";
import { Animated, Platform, View, StyleSheet } from "react-native";
import Svg, {
  Path,
  Defs,
  LinearGradient,
  Stop,
  Circle,
  Rect,
  Ellipse,
  G,
  RadialGradient,
} from "react-native-svg";
import * as T from "three";
import { Canvas, useFrame } from "./Fiber";
import { build, sculpt } from "./rig";
import { coats, Fighter } from "../characters/catalog";
import { Move, Pair } from "../game/duel";

export type Shot = {
  actor: number;
  move: Move;
  start: number;
  length: number;
  counter?: boolean;
};
type Scene = {
  fighters: Pair<Fighter>;
  shot?: Shot;
  studio?: boolean;
  capture?: boolean;
  tour?: TourFrame;
  orbit?: React.RefObject<{ yaw: number; pitch: number }>;
  light?: boolean;
  reduced: boolean;
  result?: string | null;
};
function Sky({ aspect }: { aspect: number }) {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox="0 0 400 310"
      preserveAspectRatio="none"
    >
      <Defs>
        <LinearGradient id="sky" x2="0%" y2="100%">
          <Stop stopColor="#181337" />
          <Stop offset="0.36" stopColor="#653899" />
          <Stop offset="0.66" stopColor="#ec6b87" />
          <Stop offset="1" stopColor="#381d64" />
        </LinearGradient>
        <LinearGradient id="sun" x2="0%" y2="100%">
          <Stop stopColor="#fff9ba" />
          <Stop offset="1" stopColor="#ff7e73" />
        </LinearGradient>
        <RadialGradient id="halo">
          <Stop stopColor="#ffa353" />
          <Stop offset="1" stopColor="#ff7178" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="400" height="310" fill="url(#sky)" />
      <G
        transform={`translate(200 0) scale(${400 / 310 / safeAspect} 1) translate(-200 0)`}
      >
        <Circle cx="200" cy="139" r="145" fill="url(#halo)" />
        {Array.from({ length: 48 }, (_, j) => (
          <Circle
            key={j}
            cx={(j * 137) % 400}
            cy={(j * j * 31) % 142}
            r={j % 3 === 0 ? 1 : 0.55}
            fill="#faddff"
          />
        ))}
        <Circle cx="200" cy="137" r="61" fill="url(#sun)" />
        {[0, 1, 2, 3].map((j) => (
          <Rect
            key={j}
            x="136"
            y={151 + j * 10}
            width="128"
            height={1 + j * 1.65}
            fill="#f78080"
          />
        ))}
      </G>
      <Path
        fill="#ffb191"
        opacity=".6"
        d="M0 118L132 126H0M400 87L280 95H400M400 122L235 141H400M0 93L76 98H0"
      />
      <Path
        fill="#ae5089"
        d="M0 112L89 165L122 149L179 188L209 169L234 183L312 124L345 151L400 113V310H0"
      />
      <Path
        fill="#703778"
        d="M0 160L74 151L148 198L176 186L216 206L288 162L321 174L400 91V310H0"
      />
      {[0, 1].map((i) => (
        <G key={i} transform={i ? "translate(400 0) scale(-1 1)" : undefined}>
          <Path
            fill="#412459"
            d="M0 62L16 96L21 159L35 111L42 181L98 177L132 214L179 201L204 242L201 310H0"
          />
          <Path fill="#281946" d="M0 181L58 212L83 202L161 235H202V310H0" />
          {[0, 1, 2, 3].map((j) => (
            <G
              key={j}
              transform={
                "translate(" + (j * 42 + 6) + " " + (j * 19 + 124) + ")"
              }
            >
              <Path fill="#291842" d="M0 88V5L9 -28L17 5V88Z" />
              <Path fill="#fc639d" d="M9 -18L11 25H8Z" />
            </G>
          ))}
          <Path
            fill="#362450"
            d="M0 56L21 42L11 89ZM108 90L129 83L119 112ZM145 119L151 116L150 128Z"
          />
          <Path fill="#b95ab3" d="M0 56L21 42L6 63ZM108 90L129 83L113 95Z" />
        </G>
      ))}
    </Svg>
  );
}
function stage(light?: boolean) {
  const root = new T.Group(),
    s = sculpt(root, true);
  s.part(
    new T.CylinderGeometry(4.8, 5, 0.38, 48),
    light ? "#87cebc" : "#30284c",
    0,
    -0.201,
    0,
  );
  for (const [r, c, w] of [
    [4.59, "#cf6eff", 0.06],
    [4.36, "#695287", 0.02],
    [3.47, "#614977", 0.03],
    [2.9, "#ba76c8", 0.022],
    [0.72, "#79588c", 0.027],
    [0.51, "#79588c", 0.027],
  ] as const)
    s.part(
      new T.TorusGeometry(r, w, 4, 64),
      light ? (r === 4.36 || r === 3.47 ? "#54b6a5" : "#eaffdf") : c,
      0,
      0,
      0,
      1,
      1,
      1,
      0,
      pi / 2,
    );
  for (let i = 0; i < 32; i++) {
    const t = (i * pi) / 16;
    s.box(
      light ? (i % 4 ? "#65b6ad" : "#f8fff2") : i % 4 ? "#584174" : "#ff99c2",
      Math.sin(t) * 3.89,
      0.003,
      Math.cos(t) * 3.89,
      0.095,
      0.01,
      i % 4 ? 0.24 : 0.78,
      0,
      0,
      t,
    );
  }

  // Low-poly landmarks beyond the ring make orbit and camera travel visible.
  for (let j = 0; j < 18; j++) {
    const angle = (2 * pi * j) / 18,
      r = 5.6 + (j % 3) * 0.42,
      x = Math.sin(angle) * r,
      z = Math.cos(angle) * r;
    const h = 0.72 + (j % 4) * 0.24;
    const post = new T.Group();
    root.add(post);
    post.position.set(x, 0, z);
    const lamp = sculpt(post, true);
    lamp.part(
      new T.CylinderGeometry(0.18, 0.31, h, 8),
      light ? "#489f99" : "#563d8c",
      0,
      h / 2 - 0.31,
      0,
    );
    lamp.ball(light ? "#fff7ac" : "#fd93cf", 0, h - 0.24, 0, 0.17, 0.17, 0.17);
    lamp.part(
      new T.TorusGeometry(0.29, 0.029, 4, 16),
      light ? "#effffb" : "#ae88fc",
      0,
      h - 0.24,
      0,
      1,
      1,
      1,
      0.23,
      pi / 2,
    );
    lamp.finish();
  }
  s.finish();
  return root;
}
const pi = Math.PI;
function useRig(
  { body, version, coat, crown, shades, effect, color, form, outfit }: Fighter,
  light?: boolean,
) {
  const rig = useMemo(
    () =>
      build(
        { body, version, coat, crown, shades, effect, color, form, outfit },
        light,
      ),
    [body, version, coat, crown, shades, effect, color, form, outfit, light],
  );
  useDispose(rig.root);
  return rig;
}
function useDispose(root?: T.Group) {
  useEffect(
    () => () =>
      root?.traverse((m) => {
        if (m instanceof T.Mesh) {
          if (m instanceof T.InstancedMesh) m.dispose();
          m.geometry.dispose();
          m.material.dispose();
        }
      }),
    [root],
  );
}
function lightPosts(platform: T.Group, yaw: number, studio?: boolean) {
  for (const post of platform.children)
    if (post instanceof T.Group)
      post.visible =
        !studio &&
        post.position.z * Math.cos(yaw) + post.position.x * Math.sin(yaw) < 0;
}
function World({
  fighters: [a, b],
  shot,
  studio,
  reduced,
  orbit,
  result,
  light,
  tour,
}: Scene) {
  const left = useRig(a, light),
    right = useRig(b, light);
  const platform = useMemo(() => stage(light), [light]);
  useDispose(platform);
  const guided = !!tour;
  const travel = useMemo(
    () => (guided ? flight(!!light) : null),
    [guided, light],
  );
  useDispose(travel?.root);

  useFrame(({ camera, clock, size }) => {
    const time = reduced ? 0 : clock.elapsedTime;
    const t = shot
      ? Math.max(0, Math.min(1, (Date.now() - shot.start) / shot.length))
      : 0;

    const charged = shot?.move === "ultimate";
    const ramp = Math.min(1, t * 5, Math.max(0, (0.72 - t) * 6));
    const focus = ramp * ramp * (3 - 2 * ramp);
    const view = orbit?.current;
    const blend = shot ? Math.max(0, 1 - t * 6, (t - 0.86) * 7.14) : 1;
    const yaw =
      Math.atan2(Math.sin(view?.yaw ?? 0), Math.cos(view?.yaw ?? 0)) * blend +
      (charged
        ? Math.sin(t * pi * 2) * focus * 0.58 * (shot?.actor ? 1 : -1)
        : 0);
    const pitch = (view?.pitch ?? 0) * blend;

    const impact = Math.max(0, 1 - Math.abs(t - 0.74) * 6);

    if (!(size.width > 0 && size.height > 0)) return;
    const ratio = size.width / size.height;
    const spread = tour
      ? Math.min(2.3, Math.max(1.46, (tour.w / tour.h) * 1.15))
      : Math.min(2.05, Math.max(1.45, ratio * 1.25));
    const lunge =
      shot?.move === "basic"
        ? Math.pow(
            Math.sin(
              (Math.min(1, t < 0.73 ? t / 0.73 : (1 - t) / 0.27) * pi) / 2,
            ),
            3,
          ) *
          (spread * 2 - 1.14)
        : 0;
    const x = studio ? 0 : (shot?.actor === 1 ? 1 : -1) * (spread - lunge);
    const cam = camera as T.PerspectiveCamera;
    const h = studio
      ? a.form?.startsWith("Tall")
        ? 4.28
        : 3.77
      : Math.max(
          size.height < 500 ? 8.7 : size.height < 820 ? 7.15 : 6.15,
          5.85 / ratio,
          result ? 11.8 : 0,
        );
    const zoom = studio
      ? charged
        ? -0.75
        : 0.12
      : h - Math.max(charged ? 5.8 : 4.8, (charged ? 3.86 : 3.3) / ratio);
    const center =
      (studio
        ? a.form?.startsWith("Tall")
          ? 1.75
          : 1.46
        : 1.42 - Math.max(0, h - 7) * 0.035) +
      focus * (shot?.move === "ultimate" ? 0.81 : 0.15);
    cam.fov = (2 * Math.atan((h - focus * zoom) / 17) * 180) / pi;

    // Leave the lower half of the screen free for the recap without moving either rig.
    if (result)
      cam.setViewOffset(
        size.width,
        size.height,
        0,
        size.height * 0.18,
        size.width,
        size.height,
      );
    else if (cam.view?.enabled) cam.clearViewOffset();
    else cam.updateProjectionMatrix();

    lightPosts(platform, yaw, studio);
    const kick = impact * (charged ? 0.17 : 0.055);
    cam.position.set(
      focus * x + Math.sin(yaw) * 8.3 + Math.sin(t * 123) * kick,
      center +
        1.87 +
        pitch -
        focus * (charged ? 1.63 : 0.98) +
        Math.cos(t * 114) * kick,
      Math.cos(yaw) * 8.3,
    );

    cam.lookAt(focus * x, center - 0.18 * focus, 0);
    [left, right].forEach((rig, i) => {
      const side = i === 0 ? 1 : -1,
        active = shot?.actor === i;
      const dead = result === (i ? "Victory" : "Defeat"),
        win = result === (i ? "Defeat" : "Victory");
      const move = active ? shot.move : undefined;
      rig.root.position.x = studio
        ? 0
        : side * (-spread + (dead ? 1.19 : 0) + (active ? lunge : 0));

      const drift =
        studio || result || tour
          ? 0
          : Math.sin(time * 1.85 + side) * 0.31 * (1 - focus);
      rig.root.position.z =
        drift +
        (active
          ? focus * 0.56 + Math.sin(t * pi * 2) * lunge * 0.32
          : -impact * 0.33);
      if (!studio && !result)
        rig.root.position.x +=
          side * (drift * 0.38 + (!active ? -impact * 0.24 : 0));

      rig.pose(
        time,
        side,
        move,
        t,
        active ? 0 : impact,
        win,
        dead,
        studio ? 1 : focus,
        !!shot?.counter && !active && impact > 0.12,
      );
      rig.fire(t, side, spread, active && charged && !studio);
      if (active) rig.root.rotation.y += yaw * focus;
    });
    if (tour && travel)
      travel.frame(
        cam,
        size.width,
        size.height,
        tour,
        time,
        reduced,
        left,
        right,
        platform,
        !!a.form?.startsWith("Tall"),
        focus,
        shot?.actor ?? 0,
        impact,
        !!shot,
      );
  });
  return (
    <>
      <hemisphereLight args={["#fff4fa", "#f0acff", 1.7]} />
      <directionalLight
        color="#ffe2b9"
        intensity={2.45}
        position={[-4, 7, 4]}
      />
      <directionalLight color="#ffa7e5" intensity={4} position={[2, 4, -3]} />
      {travel && <primitive object={travel.root} />}
      <primitive object={platform} />
      <primitive object={left.root} />
      {!studio && <primitive object={right.root} />}
    </>
  );
}
function Lite({ fighters, studio, shot, light, result }: Scene) {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox={
        studio ? "0 0 400 300" : result ? "-55 -105 510 650" : "0 -80 400 460"
      }
      preserveAspectRatio={result ? "xMidYMin meet" : "xMidYMid meet"}
    >
      <Ellipse
        cx="200"
        cy="288"
        rx="280"
        ry="72"
        stroke={light ? "#efffff" : "#d285ff"}
        fill={light ? "#87cebc" : "#30284c"}
      />
      {fighters.map((f, i) =>
        studio && i ? null : (
          <G
            key={i}
            transform={
              "translate(" +
              (studio ? 200 : i ? 302 : 98) +
              " 237) scale(" +
              (shot?.actor === i ? 1.15 : 1) +
              ")"
            }
          >
            <Ellipse rx="67" ry="12" fill={light ? "#569b96" : "#19142c"} />
            {f.body === "pear" ? (
              <>
                <Path fill={coats[f.coat]} d="M-51 -7L-36 -84H36L51 -7Z" />
                <Circle cy="-103" r="60" fill={coats[f.coat]} />
                <Circle cy="-103" r="51" fill="#c6ed4b" />
                <Path
                  stroke="#251637"
                  strokeWidth="7"
                  d="M-31 -117L-10 -110M31 -117L10 -110M-18 -108v13M18 -108v13M-6 -84h12"
                />
                <Path
                  fill="#32ce71"
                  d="M0 -157Q6 -198 44 -182Q37 -152 0 -157"
                />
                {f.shades && (
                  <Path
                    fill="#211334"
                    stroke="#ffd14d"
                    strokeWidth={3}
                    d="M-44 -114H44L32 -91H12L0 -108L-12 -91H-32Z"
                  />
                )}
                {f.crown && (
                  <Path
                    fill="#ffe650"
                    d="M-29 -149L-36 -180L-12 -167L0 -191L13 -167L36 -180L28 -149Z"
                  />
                )}
              </>
            ) : (
              <>
                <Path
                  fill="#262044"
                  stroke="#9a8bff"
                  strokeWidth="3"
                  d="M-46 0L-30 -90L-64 -123L-37 -147L-52 -207L-18 -179H18L52 -207L37 -147L64 -123L30 -90L46 0H12L0 -55L-12 0Z"
                />
                <Path
                  fill="#ff408d"
                  d="M-32 -156L0 -148L32 -156L0 -135ZM-28 -116L0 -81L28 -116L0 -104Z"
                />
              </>
            )}
            {[-1, 1].map((j) => (
              <Circle
                key={j}
                cx={j * 51}
                cy="-42"
                r="20"
                fill="#241838"
                stroke="#987faa"
                strokeWidth="3"
              />
            ))}
          </G>
        ),
      )}
    </Svg>
  );
}
class Safety extends React.Component<{
  children: React.ReactNode;
  fallback: React.ReactNode;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
export function Arena(props: Scene & { height: number; lite: boolean }) {
  const [aspect, resize] = useState(1);

  const glow = useState(() => new Animated.Value(0))[0];
  const shot = props.shot;
  useEffect(() => {
    glow.setValue(0);
    if (!shot || shot.move !== "ultimate" || props.reduced) return;
    const driver = Platform.OS !== "web";
    const burst = Animated.sequence([
      Animated.delay(shot.length * 0.68),
      Animated.timing(glow, {
        toValue: 0.42,
        duration: 55,
        useNativeDriver: driver,
      }),
      Animated.timing(glow, {
        toValue: 0,
        duration: 230,
        useNativeDriver: driver,
      }),
    ]);
    burst.start();
    return () => burst.stop();
  }, [glow, shot, props.reduced]);
  const [failed, set] = useState(false);
  const view = props.tour;
  const fallback = view ? (
    <View
      style={{
        position: "absolute",
        top: view.y - view.h / 2,
        left: view.x - view.w / 2,
        width: view.w,
        height: view.h,
      }}
    >
      <Lite {...props} studio={view.step !== 0 && view.step !== 5} />
    </View>
  ) : (
    <Lite {...props} />
  );
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width > 0 && layout.height > 0)
          resize(layout.width / layout.height);
      }}
      style={{ width: "100%", height: props.height, overflow: "hidden" }}
    >
      {view ? (
        <Cloudscape
          light={!!props.light}
          aspect={aspect}
          step={view.step}
          reduced={props.reduced}
        />
      ) : props.light ? (
        <Daybreak aspect={aspect} />
      ) : (
        <Sky aspect={aspect} />
      )}
      {props.lite || failed ? (
        fallback
      ) : (
        <Safety fallback={fallback}>
          <Canvas
            gl={{
              alpha: true,
              antialias: true,
              preserveDrawingBuffer: !!props.capture,
            }}
            onCreated={({ gl }) => {
              if (gl.getContext?.()?.isContextLost?.()) {
                set(true);
                return;
              }
              gl.setClearColor(0, 0);
              // Frame callbacks run outside React's error boundary.
              const render = gl.render.bind(gl);
              let stopped = false;
              gl.render = (scene, camera) => {
                if (stopped) return;
                if (gl.getContext?.()?.isContextLost?.()) {
                  stopped = true;
                  set(true);
                  return;
                }
                try {
                  render(scene, camera);
                } catch (error) {
                  stopped = true;
                  console.warn("3D unavailable", error);
                  set(true);
                }
              };
              gl.domElement?.addEventListener?.("webglcontextlost", () => {
                if (gl.domElement?.isConnected !== false) set(true);
              });
            }}
          >
            <World {...props} />
          </Canvas>
        </Safety>
      )}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: "#fffad5", opacity: glow },
        ]}
      />
    </View>
  );
}
