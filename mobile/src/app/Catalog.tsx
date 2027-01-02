import React, { useState } from "react";
import {
  View,
  TextInput,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import Svg, { Path, Circle, Ellipse, G } from "react-native-svg";
import {
  collection,
  slots,
  Slot,
  price,
  dress,
  wear,
} from "../characters/closet";
import { Items } from "./Challenge";
import { coats, rival } from "../characters/catalog";
import { useOrbit, OrbitPad } from "../arena/Orbit";
import { Arena } from "../arena/Arena";
import { Pressable, Bounce } from "./feedback";
import { T, Icon, Button, useTheme, mint } from "./ui";
import type { Screen } from "./Battle";

export function Portrait({
  index,
  plain,
  coat = 0,
}: {
  index: number;
  plain?: boolean;
  coat?: number;
}) {
  const { main, trim, hair } = plain
    ? { main: coats[coat], trim: "#fff", hair: coats[coat] }
    : collection[index];

  return (
    <Svg width={84} height={76} viewBox="0 0 96 86">
      <Circle cx={48} cy={47} r={38} fill={main} opacity={0.17} />
      {[-1, 1].map((i) => (
        <Ellipse key={i} cx={48 + i * 25} cy={36} rx={6} ry={9} fill={main} />
      ))}
      <Circle cx={48} cy={42} r={29} fill={hair} />
      <Path fill={main} d="M18 80 Q20 59 48 59 Q76 59 78 80 Q48 90 18 80" />
      <Path fill={trim} d="M28 65Q48 56 68 65L48 78Z" />
      <Ellipse cx={48} cy={46} rx={26} ry={23} fill={coats[coat]} />
      <Path fill="#44bd66" d="M47 22Q41 3 66 4Q63 16 47 22" />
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
      {plain ? null : index === 1 || index === 7 ? (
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
const sections = ["Bundles", ...slots] as const;
export function Catalog({
  s,
  save,
  done,
  studio,
  itemsPage,
}: { itemsPage?: boolean; studio: () => void; done: () => void } & Screen) {
  const { u, panel, bg, accent, muted, gold, light, line, training } =
    useTheme();
  const [tab, set] = useState<(typeof sections)[number]>("Bundles");
  const [nativeShop, select] = useState(false);
  const web = Platform.OS === "web",
    shop = web ? itemsPage : nativeShop;
  const [text, search] = useState("");
  const query = text.trim().toLowerCase();
  const [preview, show] = useState<number>();
  const [previous, remember] = useState(itemsPage);
  if (previous !== itemsPage) {
    remember(itemsPage);
    search("");
    change("Bundles");
  }
  const slot = slots.find((k) => k === tab);
  const f = s.fighter,
    look = preview === undefined ? f : dress(f, preview, slot);
  const orbit = useOrbit(),
    { width, height } = useWindowDimensions();
  const wide = web ? width >= 820 || height < 500 : width >= 900;
  const small = web && height < 690;
  const matches = collection
    .map((c, i) => ({ c, i }))
    .filter(({ c }) =>
      (c.name + " " + (slot ? c.parts[slots.indexOf(slot)] : c.parts.join(" ")))
        .toLowerCase()
        .includes(query),
    );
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
      <View
        style={
          wide ? { flex: web ? 0.8 : 1, justifyContent: "center" } : undefined
        }
      >
        <View style={[u.row, { paddingHorizontal: 16, paddingVertical: 7 }]}>
          {!web && (
            <T face="title" size={28}>
              Shop
            </T>
          )}
          <View style={u.row}>
            <Icon id="coin" color={gold} />
            <T color={gold}>{s.points} pts</T>
          </View>
          {!web && <Button title="My Pip" color={panel} onPress={studio} />}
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
              web
                ? wide
                  ? Math.max(100, Math.min(height - 220, 500))
                  : Math.min(216, height * (small ? 0.17 : 0.235))
                : wide
                  ? Math.min(height * 0.66, 540)
                  : Math.min(274, height * 0.29)
            }
          />
          {!s.settings.lite && (
            <View style={StyleSheet.absoluteFill}>
              <OrbitPad orbit={orbit} compact={web && width < 500} />
            </View>
          )}
        </View>
        <View
          style={[
            u.row,
            { paddingHorizontal: 16, paddingVertical: 6 },
            web && {
              backgroundColor: panel,
              borderRadius: 22,
              marginHorizontal: 8,
              marginTop: -12,
            },
          ]}
        >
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
                  : web && wide
                    ? "Current outfit"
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
                  s.points < price(s, preview, slot)
                    ? "Need " + (price(s, preview, slot) - s.points) + " Points"
                    : "Buy · " + price(s, preview, slot) + " Points"
                }
                disabled={s.points < price(s, preview, slot)}
                onPress={() => {
                  save(wear(s, preview, slot));
                  show(undefined);
                }}
              />
            </>
          )}
        </View>
      </View>
      <View
        style={{
          flex: 1,
          minHeight: 0,
          paddingHorizontal: 12,
          ...(web && {
            backgroundColor: panel,
            marginTop: 8,
            borderTopLeftRadius: 22,
            borderTopRightRadius: 22,
          }),
        }}
      >
        {web ? (
          <View
            style={[
              u.row,
              {
                alignSelf: "flex-start",
                width: "100%",
                maxWidth: 445,
                marginVertical: small ? 4 : 12,
                borderRadius: 25,
                backgroundColor: panel,
                paddingHorizontal: 12,
                borderColor: line,
                borderWidth: 1,
              },
            ]}
          >
            <Icon id="search" size={19} color={muted} />
            <TextInput
              style={{
                flex: 1,
                minWidth: 0,
                height: small ? 38 : 44,
                fontFamily: "body",
                fontSize: 16,
                color: muted,
              }}
              accessibilityLabel={shop ? "Search items" : "Search catalog"}
              value={text}
              placeholderTextColor={muted}
              placeholder={shop ? "Search items" : "Search catalog"}
              onChangeText={(value) => {
                search(value);
                show(undefined);
              }}
            />
            {!!text && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                style={u.action}
                onPress={() => search("")}
              >
                <Icon id="close" size={18} />
              </Pressable>
            )}
          </View>
        ) : (
          <View style={[u.row, { paddingVertical: 4 }]}>
            {["Catalog", "Items"].map((label, i) => (
              <Button
                style={{ flex: 1 }}
                title={label}
                key={label}
                color={shop === !!i ? accent : panel}
                onPress={() => {
                  select(!!i);
                  show(undefined);
                }}
              />
            ))}
          </View>
        )}
        {shop ? (
          <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 24 }}>
            <Items s={s} save={save} shop query={query} />
          </ScrollView>
        ) : (
          <>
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
                    style={
                      web ? { minHeight: 38, paddingHorizontal: 13 } : undefined
                    }
                    onPress={() => change(k)}
                  />
                ))}
              </ScrollView>
            </View>
            <ScrollView
              key={tab + query}
              contentContainerStyle={{ paddingBottom: 18 }}
            >
              <T color={muted} size={14} style={{ paddingVertical: 8 }}>
                {tab === "Bundles"
                  ? web
                    ? "Choose a look or mix individual pieces."
                    : "Choose a full look. Mix pieces in the tabs above."
                  : "Tap a worn piece again to take it off."}
              </T>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  justifyContent: web ? "flex-start" : "space-between",
                  gap: web ? 0 : 8,
                }}
              >
                {!matches.length && <T>No matching looks.</T>}
                {matches.map(({ c, i }) => {
                  const active = slot
                    ? f.outfit?.[slot] === i &&
                      !(slot === "Head" && f.crown) &&
                      !(slot === "Face" && f.shades)
                    : slots.every((k) => f.outfit?.[k] === i) &&
                      !f.crown &&
                      !f.shades;
                  const cost = price(s, i, slot);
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
                        width: web
                          ? width >= 355 && (!wide || width >= 950)
                            ? "33.333%"
                            : "50%"
                          : wide
                            ? "31.8%"
                            : "48%",
                        borderWidth: web ? 0 : 2,
                        borderColor: active || preview === i ? accent : line,
                        borderRadius: web ? 14 : 22,
                        alignItems: "center",
                        backgroundColor:
                          web && (active || preview === i) ? training : panel,
                        paddingBottom: 10,
                      }}
                    >
                      <Bounce key={String(active)}>
                        <Portrait index={i} />
                      </Bounce>
                      <T
                        size={web && !wide ? 15 : 19}
                        face="title"
                        style={web ? { textAlign: "center" } : undefined}
                      >
                        {label}
                      </T>
                      {web && (
                        <View
                          style={{
                            height: 3,
                            width: "58%",
                            backgroundColor: active || !cost ? mint : line,
                            marginVertical: 4,
                            borderRadius: 2,
                          }}
                        />
                      )}
                      <T size={13} color={cost ? gold : accent}>
                        {active
                          ? "Wearing ✓"
                          : cost
                            ? (web ? "" : slot ? "Piece · " : "Set · ") +
                              cost +
                              " Points"
                            : c.cost
                              ? "Owned"
                              : "Free"}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </>
        )}
      </View>
    </View>
  );
}
