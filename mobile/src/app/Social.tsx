import { Model, Stats } from "./Challenge";
import { Portrait } from "./Catalog";
import { collection, slots } from "../characters/closet";
import {
  Snapshot,
  locked as active,
  pack,
  unpack,
  versus,
} from "../game/challenge";
import React, { useState } from "react";
import { View, TextInput, Platform } from "react-native";
import type { Screen } from "./Battle";
import { invitation, parseInvite } from "../characters/catalog";
import { fight, type Save } from "../data/profile";
import { Label, T, Button, useTheme } from "./ui";
import { ShareCode } from "./ShareCode";

type Person = { id: string; name: string; snapshot?: Snapshot; card?: string };
type Contact = Person & {
  status: "friend" | "incoming" | "sent";
  card?: string;
};
export type Session = Person & {
  token: string;
  cloud?: { revision: number; data: Save } | null;
  people: Contact[];
  found?: Person;
  shared: boolean;
  listed: boolean;
  publicList: Person[];
  blocked: Person[];
  page: number;
  more: boolean;
};
const endpoint =
  Platform.OS === "web" &&
  (location.protocol === "https:" ||
    (location.protocol === "http:" &&
      ["127.0.0.1", "localhost"].includes(location.hostname) &&
      location.port !== "4188"))
    ? "/social"
    : process.env.EXPO_PUBLIC_SOCIAL_URL?.startsWith("https://")
      ? process.env.EXPO_PUBLIC_SOCIAL_URL
      : null;
export type RestoreResult =
  { kind: "ok"; session: Session } | { kind: "invalid" } | { kind: "offline" };
export async function restoreSession(token: string): Promise<RestoreResult> {
  if (!endpoint || !token) return { kind: "offline" };
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ action: "refresh" }),
    });
    if (response.status === 401) return { kind: "invalid" };
    if (!response.ok) return { kind: "offline" };
    const data = (await response.json()) as Session;
    if (!data || typeof data.token !== "string" || typeof data.id !== "string")
      return { kind: "offline" };
    return { kind: "ok", session: data };
  } catch {
    return { kind: "offline" };
  }
}
export function Social({
  s,
  save,
  session,
  set,
  enter,
  page,
  navigate,
  pending,
  syncStatus,
}: Screen & {
  session?: Session;
  set: (data?: Session) => void;
  enter: () => void;
  page: string;
  navigate: (
    k: "Account" | "Social" | "Friends" | "Public" | "Battle" | "Invite",
  ) => void;
  pending: boolean;
  syncStatus?: string;
}) {
  const { u, muted, accent, panel } = useTheme();
  const [name, rename] = useState(""),
    [password, secret] = useState(""),
    [query, search] = useState("");
  const [busy, wait] = useState(false),
    [message, say] = useState(""),
    [code, paste] = useState("");
  const [signIn, toggle] = useState(false);
  const current = invitation(s.defense.fighter, s.defense.plan);
  const locked = active(s);
  async function run(action: string, target?: string, page = 0) {
    if (!endpoint || busy) return;
    wait(true);
    say("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session ? { Authorization: "Bearer " + session.token } : {}),
        },
        body: JSON.stringify({
          action,
          target,
          query: query.trim(),
          ...(!session ? { name, password } : {}),
          page,
          snapshot: action === "share" ? pack(s) : undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) set();
        say(data.message);
        return;
      }
      secret("");
      search("");
      set(action === "logout" ? undefined : data);
      if (action === "search" && !data.found)
        say(
          data.self
            ? "That’s you."
            : "Player not found. Enter an exact username or UID.",
        );
      if (action === "share")
        say("Your saved defense is available to accepted friends.");
    } catch {
      say("Account service unavailable. You can still play by code.");
    } finally {
      wait(false);
    }
  }
  const button = (
    title: string,
    action: string,
    target?: string,
    quiet = false,
  ) => (
    <Button
      title={title}
      disabled={busy}
      color={quiet ? panel : accent}
      onPress={() => void run(action, target)}
    />
  );
  function challenge(card?: string) {
    const enemy = card ? parseInvite(card) : null;
    if (!enemy) return null;
    return (
      <Button
        disabled={locked}
        title={"Battle " + enemy.fighter.name}
        onPress={() => {
          save({ ...s, battle: fight(s, enemy) });
          enter();
        }}
      />
    );
  }
  const board = page === "Leaderboard",
    account = page === "Account",
    everyone = page === "Public",
    arena = everyone || page === "Friends",
    social = page === "Social";
  const [filter, change] = useState(""),
    [adding, add] = useState(false),
    [selected, look] = useState("");
  const friends = session?.people.filter((p) => p.status === "friend") ?? [];
  const requests = session?.people.filter((p) => p.status !== "friend") ?? [];
  const roster = everyone
    ? (session?.publicList ?? [])
    : friends.filter(
        (p) =>
          !social || p.name.toLowerCase().includes(filter.trim().toLowerCase()),
      );
  if (board)
    roster.sort(
      (a, b) =>
        (b.snapshot?.lifetime ?? -1) - (a.snapshot?.lifetime ?? -1) ||
        a.id.localeCompare(b.id),
    );
  function row(p: Person) {
    const v = p.snapshot,
      d = v && unpack(v);
    const outfit = d?.fighter.outfit;
    const head = outfit?.Head ?? outfit?.Torso;
    const full =
      head !== undefined &&
      slots.every((slot) => outfit?.[slot] === head) &&
      !d?.fighter.crown &&
      !d?.fighter.shades;
    const show = selected === p.id;
    const rank =
      board && v
        ? "#" +
          (roster.findIndex((a) => a.snapshot?.lifetime === v.lifetime) + 1) +
          "  "
        : "";
    return (
      <View style={u.card} key={p.id}>
        <View style={u.row}>
          {d && (
            <Portrait
              index={head ?? 0}
              plain={head === undefined}
              coat={d.fighter.coat}
            />
          )}
          <View style={{ flex: 1 }}>
            <T size={23} face="title">
              {rank}
              {p.name}
            </T>
            {v && d ? (
              <>
                <T color={accent}>{v.lifetime} lifetime Points</T>
                <T>
                  {full
                    ? collection[head].name
                    : head === undefined && !Object.keys(outfit ?? {}).length
                      ? "Classic Pip"
                      : "Mixed outfit"}
                </T>
              </>
            ) : (
              <T>No shared profile yet.</T>
            )}
          </View>
        </View>
        {d && v ? (
          <>
            <Stats build={v.build} />
            {show && (
              <>
                <Model fighter={d.fighter} s={s} />
                <T>
                  {d.fighter.name} · {d.fighter.signature}
                </T>
                {slots.map((k, n) => {
                  const id = outfit?.[k];
                  return id !== undefined ? (
                    <T key={k}>
                      {k} · {collection[id].parts[n]}
                    </T>
                  ) : null;
                })}
              </>
            )}
            <Button
              title={show ? "Close profile" : "View " + p.name}
              color={panel}
              onPress={() => look(show ? "" : p.id)}
            />
            {arena && (
              <Button
                title={"Battle " + d.fighter.name}
                disabled={locked}
                onPress={() => {
                  save({
                    ...s,
                    battle: {
                      ...versus(s, v),
                      ...(Platform.OS === "web"
                        ? {
                            opponent: p.name,
                            origin: { profile: p.id, user: session?.id },
                          }
                        : {}),
                    },
                  });
                  enter();
                }}
              />
            )}
          </>
        ) : (
          arena && challenge(p.card)
        )}
        {social && (
          <>
            <T color={muted}>UID {p.id}</T>
            <View style={u.row}>
              {button("Remove friend", "remove", p.id, true)}
              {button("Block", "block", p.id, true)}
            </View>
          </>
        )}
      </View>
    );
  }
  return (
    <View
      style={[u.pad, { maxWidth: 590, width: "100%", alignSelf: "center" }]}
    >
      <Label>
        {endpoint === "/social"
          ? "Local practice · Unverified"
          : endpoint
            ? "Account service"
            : "Offline"}
      </Label>
      <T face="title" size={33}>
        {board
          ? "Friends leaderboard"
          : arena
            ? everyone
              ? "Public challenges"
              : "Battle friends"
            : account
              ? (session?.name ?? (signIn ? "Sign in" : "Create account"))
              : "Friends"}
      </T>
      {arena && (
        <>
          {Platform.OS !== "web" && (
            <View style={u.row}>
              {(["Battle", "Friends", "Public"] as const).map((k) => (
                <Button
                  key={k}
                  title={k === "Battle" ? "Bot" : k}
                  style={{ flex: 1 }}
                  color={page === k ? accent : panel}
                  onPress={() => navigate(k)}
                />
              ))}
            </View>
          )}
          <T>
            {everyone
              ? "Players who enabled public challenges."
              : "Challenge an accepted friend’s saved defense."}{" "}
            These are offline opponents.{" "}
            {Platform.OS === "web"
              ? "They can replay your fighter and moves in their Defense Log."
              : ""}
          </T>
        </>
      )}
      {board && (
        <>
          <T>
            Ranked by lifetime training Points from shared profiles. Spending
            never lowers rank.
          </T>
          <T face="title" size={22} color={accent}>
            You · {s.lifetime} lifetime Points
          </T>
          <Stats build={pack(s).build} />
        </>
      )}
      {session ? (
        <>
          {account ? (
            <>
              <T>UID {session.id}</T>
              {!!syncStatus && (
                <T color={muted} accessibilityLiveRegion="polite">
                  {syncStatus}
                </T>
              )}
              <T>
                Share this Pip’s outfit, level, lifetime Points, perk and moves
                with accepted friends. Refresh your snapshot after changes.
              </T>
              {button(
                session.shared
                  ? "Update shared defense"
                  : "Share defense with friends",
                "share",
              )}
              {session.shared && (
                <>
                  {button(
                    session.listed
                      ? "Leave public list"
                      : "Enable public challenges",
                    session.listed ? "hide" : "list",
                  )}
                  {button("Withdraw profile", "withdraw", undefined, true)}
                </>
              )}
              {session.blocked.map((p) => (
                <View key={p.id}>
                  {button("Unblock " + p.name, "unblock", p.id, true)}
                </View>
              ))}
              {button("Sign out", "logout", undefined, true)}
              <Button title="My friends" onPress={() => navigate("Social")} />
            </>
          ) : (
            <>
              {social && (
                <>
                  <TextInput
                    accessibilityLabel="Filter friends"
                    placeholder="Filter friends"
                    placeholderTextColor={muted}
                    value={filter}
                    style={u.field}
                    onChangeText={change}
                  />
                  <View style={u.row}>
                    <Button
                      title={adding ? "Close search" : "Add friend"}
                      onPress={() => add(!adding)}
                    />
                    <Button
                      title="Account"
                      color={panel}
                      onPress={() => navigate("Account")}
                    />
                  </View>
                  {adding && (
                    <>
                      <TextInput
                        accessibilityLabel="Username or UID"
                        autoCapitalize="none"
                        placeholder="Exact username or UID"
                        value={query}
                        onChangeText={search}
                        style={u.field}
                        placeholderTextColor={muted}
                      />
                      {button("Search", "search")}
                      {session.found && (
                        <>
                          <T>{session.found.name}</T>
                          {!session.people.some(
                            (p) => p.id === session.found?.id,
                          ) ? (
                            button("Send request", "add", session.found.id)
                          ) : (
                            <T>
                              {friends.some((p) => p.id === session.found?.id)
                                ? "Already friends"
                                : "Request pending"}
                            </T>
                          )}
                        </>
                      )}
                    </>
                  )}
                  {s.invitedBy &&
                    session.id !== s.invitedBy &&
                    !session.people.some((p) => p.id === s.invitedBy) &&
                    !session.blocked.some((p) => p.id === s.invitedBy) &&
                    button("Add your challenger", "add", s.invitedBy)}
                  <Label>Requests · {requests.length}</Label>
                  {requests.map((p) => (
                    <View style={u.card} key={p.id}>
                      <T>{p.name}</T>
                      {p.status === "incoming" ? (
                        button("Accept", "accept", p.id)
                      ) : (
                        <T>Request sent</T>
                      )}
                      <View style={u.row}>
                        {button(
                          p.status === "incoming"
                            ? "Decline"
                            : "Cancel request",
                          "remove",
                          p.id,
                          true,
                        )}
                        {button("Block", "block", p.id, true)}
                      </View>
                    </View>
                  ))}
                  <Label>Friends · {friends.length}</Label>
                </>
              )}
              {button(
                everyone ? "Refresh public" : "Refresh friends",
                "refresh",
                undefined,
                true,
              )}
              {!roster.length && (
                <>
                  <T>
                    {everyone
                      ? "No public challenges here yet."
                      : filter
                        ? "No matches."
                        : "Start by adding a friend."}
                  </T>
                  {!social && !everyone && (
                    <Button
                      title="Add friend"
                      onPress={() => navigate("Social")}
                    />
                  )}
                </>
              )}
              {roster.map(row)}
              {everyone && (
                <View style={u.row}>
                  <Button
                    title="Previous"
                    disabled={!session.page || busy}
                    onPress={() =>
                      void run("refresh", undefined, session.page - 1)
                    }
                  />
                  <T>{session.page + 1}</T>
                  <Button
                    title="Next"
                    disabled={!session.more || busy}
                    onPress={() =>
                      void run("refresh", undefined, session.page + 1)
                    }
                  />
                </View>
              )}
            </>
          )}
        </>
      ) : !account && endpoint ? (
        <>
          <T>Sign in to find friends and compare saved Pips.</T>
          <Button
            title="Sign in or register"
            onPress={() => navigate("Account")}
          />
        </>
      ) : endpoint ? (
        <>
          <T color={muted}>
            Find players by name or UID and challenge a friend’s saved fighter.
            Signed-in progress syncs between browsers. Guests play on this
            device.
          </T>
          <TextInput
            accessibilityLabel="Username"
            style={u.field}
            placeholder="Username · 3+ characters"
            autoCapitalize="none"
            value={name}
            onChangeText={rename}
            placeholderTextColor={muted}
          />
          <TextInput
            accessibilityLabel="Password"
            style={u.field}
            secureTextEntry
            placeholder="Password · 8+ characters"
            autoCapitalize="none"
            value={password}
            onChangeText={secret}
            placeholderTextColor={muted}
          />
          {button(
            signIn ? "Sign in" : "Create account",
            signIn ? "login" : "join",
          )}
          <Button
            color={panel}
            title={
              signIn ? "New player? Sign up" : "Already registered? Sign in"
            }
            onPress={() => {
              say("");
              toggle(!signIn);
            }}
          />
        </>
      ) : (
        <T color={muted}>
          Account search needs a connected server. Share a defense code to
          battle offline.
        </T>
      )}
      {busy && <T>Connecting…</T>}
      {!!message && (
        <T accessibilityLiveRegion="polite" color={accent}>
          {message}
        </T>
      )}
      {pending && (
        <Button
          title="Back to challenge"
          color={panel}
          onPress={() => navigate("Invite")}
        />
      )}
      {locked && <T>Finish the current battle before starting a challenge.</T>}
      {social && (
        <>
          <Label>Play by code · unverified</Label>
          <ShareCode code={current} />
          <TextInput
            accessibilityLabel="Paste defense"
            value={code}
            autoCapitalize="none"
            onChangeText={paste}
            placeholder="Paste an FW1 defense"
            placeholderTextColor={muted}
            style={u.field}
            maxLength={1600}
          />
          {code
            ? (challenge(code.trim()) ?? <T>Check the defense code.</T>)
            : null}
        </>
      )}
    </View>
  );
}
