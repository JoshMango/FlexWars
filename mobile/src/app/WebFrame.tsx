import React from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import type { Route } from "../../App";
import { T, Icon, IconName, mint, onMint, useTheme } from "./ui";
import type { Session } from "./Social";
import { Pressable } from "./feedback";
import { activeDailyStreak, type Save } from "../data/profile";
import { Portrait } from "./Catalog";

const main: [Route, string, IconName][] = [
  ["Battle", "Battle", "Battle"],
  ["Train", "Train", "Train"],
  ["Create", "My Pip", "Create"],
  ["Shop", "Shop", "Shop"],
  ["Leaderboard", "Leaderboard", "Leaderboard"],
  ["Social", "Social", "Social"],
  ["Defense Log", "Log", "log"],
];
const tools: [Route, string, IconName][] = [
  ["Record", "Fight record", "crown"],
  ["Tutorial", "Play tutorial", "play"],
  ["Settings", "Settings", "settings"],
];
const groups: [Route, string][][] = [
  [
    ["Train", "Training"],
    ["Study", "Study decks"],
  ],
  [
    ["Battle", "Bot"],
    ["Friends", "Friends"],
    ["Public", "Public"],
    ["Clash", "Clash"],
  ],
  [
    ["Create", "Design"],
    ["Level Up", "Level Up"],
    ["Build", "Build"],
  ],
  [
    ["Shop", "Catalog"],
    ["Items", "Items"],
  ],
  [
    ["Defense Log", "Defense Log"],
    ["Attack Log", "Attack Log"],
  ],
];
export function WebFrame({
  children,
  tab,
  go,
  back,
  session,
  s,
  leave,
  show,
  open,
  bot,
  unread,
}: React.PropsWithChildren<{
  tab: Route;
  go: (to: Route) => void;
  back?: () => void;
  session?: Session;
  s: Save;
  leave: () => void;
  open: boolean;
  show: (value: boolean) => void;
  bot: () => void;
  unread: number;
}>) {
  const {
    u,
    ink,
    bg,
    panel,
    line,
    muted,
    light,
    accent,
    gold,
    training,
    nav,
    pink,
    reward,
  } = useTheme();
  const [now, setNow] = React.useState(Date.now);
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  const streakDays = activeDailyStreak(s.streak, now);
  const { width, height } = useWindowDimensions();
  const compact = width < 1080,
    phone = width < 700,
    slim = height < 500;
  const group = groups.find((entries) =>
    entries.some(([route]) => route === tab),
  );
  const section = group?.[0][0] ?? tab;
  const size = compact ? (width < 370 ? 48 : phone ? 59 : 74) : 196;
  const f = s.fighter;
  const activeBot =
    tab === "Battle" &&
    (!s.battle ||
      s.battle.mode === "exhibition" ||
      s.battle.mode === "practice");
  const renderLink = ([to, label, id]: [Route, string, IconName]) => {
    const active = section === to;
    return (
      <Pressable
        accessibilityLabel={label}
        key={to}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => go(to)}
        style={({ pressed }) => ({
          minHeight: compact ? 50 : 48,
          flexDirection: compact ? "column" : "row",
          borderRadius: compact ? 15 : 18,
          paddingHorizontal: compact ? 0 : 15,
          alignItems: "center",
          justifyContent: compact ? "center" : "flex-start",
          gap: compact ? 2 : 13,
          backgroundColor: active ? training : pressed ? training : nav,
        })}
      >
        <Icon
          id={id}
          color={active ? accent : muted}
          size={compact ? 20 : 22}
        />
        <T
          face={active ? "title" : "body"}
          color={active ? accent : ink}
          size={compact ? (width < 370 ? 9 : 11) : 17}
          numberOfLines={1}
        >
          {compact && label === "Leaderboard"
            ? "Ranks"
            : compact && label === "Fight record"
              ? "Record"
              : compact && label === "Play tutorial"
                ? "Tutorial"
                : label}
        </T>
        {to === "Defense Log" && unread > 0 && (
          <View
            accessible
            accessibilityLabel={
              unread + (unread === 1 ? " unread defense" : " unread defenses")
            }
            style={{
              position: "absolute",
              top: compact ? 0 : 13,
              right: compact ? 1 : 12,
              backgroundColor: mint,
              borderRadius: 12,
              minWidth: 19,
              height: 19,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 4,
            }}
          >
            <T color={onMint} size={12} face="title">
              {unread > 99 ? "99+" : unread}
            </T>
          </View>
        )}
      </Pressable>
    );
  };
  const center = group ? (
    <View
      style={[
        u.row,
        {
          backgroundColor: light ? panel : bg,
          borderRadius: 25,
          padding: 3,
          gap: 1,
          width: "100%",
          maxWidth: group.length === 2 ? 302 : 348,
        },
      ]}
    >
      {group.map(([to, label]) => {
        const active = to === tab && (to !== "Battle" || activeBot);
        return (
          <Pressable
            key={to}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() =>
              to === "Battle" && tab === "Battle" ? bot() : go(to)
            }
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: light ? panel : active ? mint : bg,
              borderRadius: light ? 0 : 21,
              borderBottomWidth: light ? 3 : 0,
              borderBottomColor: active ? mint : "transparent",
              minHeight: slim ? 34 : 38,
            }}
          >
            <T
              color={light ? (active ? accent : muted) : active ? onMint : ink}
              size={15}
              style={light ? { letterSpacing: 0.6 } : undefined}
            >
              {label}
            </T>
          </Pressable>
        );
      })}
    </View>
  ) : (
    <T size={22} face="title">
      {tab === "Record" ? "Fight record" : tab}
    </T>
  );
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <View
        style={{
          backgroundColor: panel,
          borderBottomWidth: 1,
          borderColor: line,
        }}
      >
        <View
          style={[
            u.row,
            {
              height: slim ? 50 : phone ? 54 : 70,
              paddingHorizontal: phone ? 4 : 15,
              gap: 0,
            },
          ]}
        >
          <View
            style={[u.row, { gap: 2, flex: 1, justifyContent: "flex-start" }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Main menu"
              accessibilityState={{ expanded: open }}
              style={u.action}
              onPress={() => show(!open)}
            >
              <Icon id="menu" size={24} />
            </Pressable>
            {back && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={back}
                style={u.action}
              >
                <View style={{ transform: [{ rotate: "180deg" }] }}>
                  <Icon id="next" />
                </View>
              </Pressable>
            )}
            {(width >= 916 || (phone && width >= 335)) && (
              <T face="italic" size={phone ? 21 : 29}>
                FLEX
                <T face="italic" size={phone ? 21 : 29} color={accent}>
                  WARS
                </T>
              </T>
            )}
          </View>
          {!phone && (
            <View style={{ width: "43%", alignItems: "center" }}>{center}</View>
          )}
          <View
            style={[
              u.row,
              { flex: 1, justifyContent: "flex-end", gap: phone ? 5 : 14 },
            ]}
          >
            {(width >= 890 || (phone && width >= 380)) && (
              <View style={[u.row, { gap: phone ? 4 : 10 }]}>
                {streakDays > 0 &&
                  (width >= 980 || (phone && width >= (back ? 445 : 415))) && (
                    <View
                      accessible
                      accessibilityLabel={streakDays + "-day training streak"}
                      style={[
                        u.row,
                        {
                          gap: phone ? 3 : 4,
                          paddingHorizontal: phone ? 5 : 9,
                          paddingVertical: phone ? 2 : 4,
                          borderRadius: 14,
                          backgroundColor: reward,
                        },
                      ]}
                    >
                      <Icon id="flame" color={gold} size={phone ? 14 : 16} />
                      <T color={gold} size={phone ? 13 : 14}>
                        {streakDays}d
                      </T>
                    </View>
                  )}
                <View style={[u.row, { gap: 4 }]}>
                  <Icon id="coin" color={gold} size={17} />
                  <T color={gold} size={14}>
                    {s.points}
                  </T>
                </View>
              </View>
            )}
            {session ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Profile · " + session.name}
                style={[u.row, { gap: 8 }]}
                onPress={() => go("Account")}
              >
                {!compact && (
                  <T numberOfLines={1} style={{ maxWidth: 110 }}>
                    {session.name}
                  </T>
                )}
                <View
                  style={{
                    height: 44,
                    width: 44,
                    borderRadius: 22,
                    overflow: "hidden",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: training,
                    borderWidth: 2,
                    borderColor: accent,
                  }}
                >
                  <View style={{ transform: [{ scale: 0.57 }] }}>
                    <Portrait
                      index={f.outfit?.Head ?? 0}
                      plain={f.outfit?.Head === undefined}
                      coat={f.coat}
                    />
                  </View>
                </View>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sign in/register"
                onPress={() => go("Account")}
                style={{
                  backgroundColor: mint,
                  borderRadius: 24,
                  paddingHorizontal: phone ? 12 : 18,
                  minHeight: 40,
                  justifyContent: "center",
                }}
              >
                <T color={onMint} face="title" size={phone ? 14 : 16}>
                  Sign in/register
                </T>
              </Pressable>
            )}
          </View>
        </View>
        {phone && group && (
          <View
            style={{
              alignItems: "center",
              paddingHorizontal: 10,
              paddingBottom: 5,
            }}
          >
            {center}
          </View>
        )}
      </View>
      <View style={{ flexDirection: "row", flex: 1, minHeight: 0 }}>
        <nav
          aria-label="Main navigation"
          aria-hidden={!open}
          inert={!open}
          style={{
            display: "flex",
            flexDirection: "column",
            flex: "0 0 " + size + "px",
            marginLeft: open ? 0 : -size,
            transition:
              s.settings.reduced ||
              window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "none"
                : "margin-left 250ms cubic-bezier(0.22, 0.75, 0.24, 1)",
          }}
        >
          <ScrollView
            style={{
              width: size,
              flex: 1,
              backgroundColor: nav,
              borderRightWidth: 1,
              borderColor: line,
            }}
            contentContainerStyle={{
              padding: compact ? 3 : 12,
              paddingVertical: compact ? 5 : 22,
              flexGrow: 1,
              gap: compact ? 1 : 6,
            }}
          >
            {main.map(renderLink)}
            <View style={{ flex: 1, minHeight: 8 }} />
            {s.journey && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Leave challenge"
                style={{
                  minHeight: 44,
                  justifyContent: "center",
                  alignItems: "center",
                }}
                onPress={leave}
              >
                <T size={compact ? 11 : 15} color={pink}>
                  {compact ? "Leave" : "Leave challenge"}
                </T>
              </Pressable>
            )}
            <View
              style={{ marginVertical: 6, height: 1, backgroundColor: line }}
            />
            {tools.map(renderLink)}
            {!compact && (
              <T
                color={muted}
                size={13}
                style={{ paddingLeft: 16, marginTop: 6 }}
              >
                {session ? "Signed in" : "Guest play"}
              </T>
            )}
          </ScrollView>
        </nav>
        <View style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
          {children}
        </View>
      </View>
    </View>
  );
}
