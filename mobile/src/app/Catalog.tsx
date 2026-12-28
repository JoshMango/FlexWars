import React, { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import Svg, { Path, Circle, Ellipse, G } from "react-native-svg";
import {
  forms,
  collection,
  slots,
  Slot,
  price,
  dress,
  wear,
} from "../characters/closet";
import { rival } from "../characters/catalog";
import { useOrbit, OrbitPad } from "../arena/Orbit";
import { Arena } from "../arena/Arena";
import { Pressable, Bounce } from "./feedback";
import { T, Icon, Button, useTheme } from "./ui";
import type { Screen } from "./Battle";

function Portrait({ index }: { index: number }) {
  const { main, trim, hair, form } = collection[index];
  const animal = form === "Animal",
    girl = form.includes("girl") || form === "Chibi";
  return (
    <Svg width={84} height={76} viewBox="0 0 96 86">
      <Circle cx={48} cy={47} r={38} fill={main} opacity={0.17} />
      {[-1, 1].map((i) => (
        <Ellipse
          key={i}
          cx={48 + i * 25}
          cy={animal ? 21 : 36}
          rx={animal ? 10 : girl ? 14 : 6}
          ry={animal ? 19 : girl ? 15 : 9}
          fill={hair}
        />
      ))}
      <Circle cx={48} cy={42} r={29} fill={hair} />
      <Path fill={main} d="M18 80 Q20 59 48 59 Q76 59 78 80 Q48 90 18 80" />
      <Path fill={trim} d="M28 65Q48 56 68 65L48 78Z" />
      <Ellipse
        cx={48}
        cy={46}
        rx={26}
        ry={23}
        fill={
          animal
            ? "#fff2df"
            : index === 3 || index === 4
              ? "#c87e57"
              : "#ffdaaf"
        }
      />
      {!animal && (
        <Path
          fill={hair}
          d="M20 47Q13 12 49 11Q76 10 77 45L63 32L58 39L44 30L45 38L34 31Z"
        />
      )}
      {[-1, 1].map((i) => (
        <G key={i}>
          <Ellipse cx={48 + i * 11} cy={48} rx={4} ry={5.5} fill="#24304b" />
          <Circle cx={47 + i * 11} cy={46} r={1.6} fill="white" />
          <Ellipse cx={48 + i * 18} cy={54} rx={4} ry={2.3} fill="#ff8f85" />
        </G>
      ))}
      <Path
        d="M44 56Q48 61 52 56"
        stroke="#342239"
        strokeWidth={2}
        fill="none"
      />
      {index === 1 || index === 7 ? (
        <Ellipse
          cx={48}
          cy={12}
          rx={24}
          ry={6}
          stroke={main}
          strokeWidth={4}
          fill="none"
        />
      ) : index === 2 ? (
        <Path fill={main} d="M18 29Q23 -8 73 16L81 30Z" />
      ) : index === 6 ? (
        <Path d="M18 5L36 22H22ZM78 5L63 22H74Z" fill={main} />
      ) : (
        <G>
          <Path fill={main} d="M44 9L64 17L80 6L79 28L63 21L47 32Z" />
          <Circle cx={63} cy={19} r={6} fill={trim} />
        </G>
      )}
    </Svg>
  );
}
const sections = ["Bundles", "Body", ...slots] as const;
export function Catalog({ s, save, done }: { done: () => void } & Screen) {
  const { u, panel, bg, accent, muted, gold, light, line } = useTheme();
  const [tab, set] = useState<(typeof sections)[number]>("Bundles");
  const [preview, show] = useState<number>();
  const slot = slots.find((k) => k === tab);
  const f = s.fighter,
    look = preview === undefined ? f : dress(f, preview, slot);
  const orbit = useOrbit(),
    { width, height } = useWindowDimensions();
  const wide = width >= 900;
  function change(k: typeof tab) {
    show(undefined);
    set(k);
  }
  const patch = (next: typeof f) => save({ ...s, fighter: next });
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: bg,
        flexDirection: wide ? "row" : "column",
      }}
    >
      <View style={wide ? { flex: 1, justifyContent: "center" } : undefined}>
        <View style={[u.row, { paddingHorizontal: 16, paddingVertical: 7 }]}>
          <T face="title" size={28}>
            Catalog
          </T>
          <View style={u.row}>
            <Icon id="coin" color={gold} />
            <T color={gold}>{s.gold}</T>
          </View>
          <Button title="Done" onPress={done} />
        </View>
        <View>
          <Arena
            orbit={orbit.view}
            studio
            light={light}
            fighters={[look, rival]}
            reduced={s.settings.reduced}
            lite={s.settings.lite}
            height={
              wide ? Math.min(height * 0.66, 540) : Math.min(274, height * 0.29)
            }
          />
          {!s.settings.lite && (
            <View style={StyleSheet.absoluteFill}>
              <OrbitPad orbit={orbit} />
            </View>
          )}
        </View>
        <View style={[u.row, { paddingHorizontal: 16, paddingVertical: 6 }]}>
          <View style={{ flex: 1 }}>
            <T size={19} face="title">
              {preview === undefined
                ? (look.form ?? "Pip")
                : collection[preview].name}
            </T>
            <T color={muted} size={13}>
              {preview !== undefined
                ? "Try-on only"
                : s.settings.lite
                  ? "Simplified preview"
                  : "Drag to rotate"}
            </T>
          </View>
          {preview === undefined ? (
            <Button
              title="Reset outfit"
              color={panel}
              onPress={() =>
                patch({ ...f, outfit: {}, crown: false, shades: false })
              }
            />
          ) : (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel try-on"
                onPress={() => show(undefined)}
                style={u.action}
              >
                <Icon id="close" />
              </Pressable>
              <Button
                title={
                  s.gold < price(s, preview)
                    ? "Need " + (price(s, preview) - s.gold) + " gold"
                    : "Buy · " + price(s, preview) + " gold"
                }
                disabled={s.gold < price(s, preview)}
                onPress={() => {
                  save(wear(s, preview, slot));
                  show(undefined);
                }}
              />
            </>
          )}
        </View>
      </View>
      <View style={{ flex: 1, minHeight: 0, paddingHorizontal: 12 }}>
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6, paddingVertical: 6 }}
          >
            {sections.map((k) => (
              <Button
                title={k}
                key={k}
                color={tab === k ? accent : panel}
                onPress={() => change(k)}
              />
            ))}
          </ScrollView>
        </View>
        <ScrollView key={tab} contentContainerStyle={{ paddingBottom: 18 }}>
          <T color={muted} size={14} style={{ paddingVertical: 8 }}>
            {tab === "Bundles"
              ? "Choose a full look. Mix pieces in the tabs above."
              : tab === "Body"
                ? "Every look fits every body."
                : "Tap a worn piece again to take it off."}
          </T>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            {tab === "Body"
              ? forms.map((form) => (
                  <Button
                    key={form}
                    title={form}
                    color={(f.form ?? "Pip") === form ? accent : panel}
                    style={{ width: "48%" }}
                    onPress={() => patch({ ...f, form })}
                  />
                ))
              : collection.map((c, i) => {
                  const active = slot
                    ? f.outfit?.[slot] === i &&
                      !(slot === "Head" && f.crown) &&
                      !(slot === "Face" && f.shades)
                    : f.form === c.form &&
                      slots.every((k) => f.outfit?.[k] === i) &&
                      !f.crown &&
                      !f.shades;
                  const cost = price(s, i);
                  const label = slot
                    ? c.parts[slots.indexOf(slot as Slot)]
                    : c.name;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      accessibilityState={{ selected: active }}
                      key={i}
                      onPress={() => {
                        if (cost) {
                          show(i);
                          return;
                        }
                        show(undefined);
                        if (active && !slot) patch({ ...f, outfit: {} });
                        else save(wear(s, i, slot));
                      }}
                      style={{
                        width: wide ? "31.8%" : "48.5%",
                        borderWidth: 2,
                        borderColor: active || preview === i ? accent : line,
                        borderRadius: 22,
                        alignItems: "center",
                        backgroundColor: panel,
                        paddingBottom: 10,
                      }}
                    >
                      <Bounce key={String(active)}>
                        <Portrait index={i} />
                      </Bounce>
                      <T size={19} face="title">
                        {label}
                      </T>
                      <T size={13} color={cost ? gold : accent}>
                        {active
                          ? "Wearing ✓"
                          : cost
                            ? "Set · " + cost + " gold"
                            : c.cost
                              ? "Owned"
                              : "Free"}
                      </T>
                    </Pressable>
                  );
                })}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
