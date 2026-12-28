import React, { useState } from "react";
import { View, TextInput, Platform } from "react-native";
import type { Screen } from "./Battle";
import { invitation, parseInvite } from "../characters/catalog";
import { fight } from "../data/profile";
import { Label, T, Button, useTheme } from "./ui";
import { ShareCode } from "./ShareCode";

type Person = { id: string; name: string };
type Contact = Person & {
  status: "friend" | "incoming" | "sent";
  card?: string;
};
export type Session = Person & {
  token: string;
  people: Contact[];
  found?: Person;
  shared: boolean;
};
const endpoint =
  Platform.OS === "web" &&
  location.protocol === "http:" &&
  ["127.0.0.1", "localhost"].includes(location.hostname) &&
  location.port !== "4188"
    ? "/social"
    : process.env.EXPO_PUBLIC_SOCIAL_URL?.startsWith("https://")
      ? process.env.EXPO_PUBLIC_SOCIAL_URL
      : null;
export function Social({
  s,
  save,
  session,
  set,
  enter,
}: Screen & {
  session?: Session;
  set: (data?: Session) => void;
  enter: () => void;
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
  const locked = !!s.battle?.log.length && !s.battle.log.at(-1)?.result;
  async function run(action: string, target?: string) {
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
          card: action === "share" ? current : undefined,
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
        say("No other player found. Enter an exact username or UID.");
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
  return (
    <View
      style={[u.pad, { maxWidth: 590, width: "100%", alignSelf: "center" }]}
    >
      <Label>
        Social ·{" "}
        {endpoint === "/social"
          ? "Local test server"
          : endpoint
            ? "Account service"
            : "Offline"}
      </Label>
      <T face="title" size={32}>
        {session ? session.name : "Battle friends"}
      </T>
      {session ? (
        <>
          <View style={u.row}>
            <T>UID {session.id}</T>
            {button("Sign out", "logout", undefined, true)}
          </View>
          <Label>Find a player</Label>
          <TextInput
            accessibilityLabel="Username or UID"
            placeholder="Exact username or UID"
            placeholderTextColor={muted}
            autoCapitalize="none"
            style={u.field}
            value={query}
            onChangeText={search}
          />
          <View style={u.row}>
            {button("Search", "search")}
            {button("Refresh friends", "refresh", undefined, true)}
          </View>
          {session.found &&
            !session.people.some((p) => p.id === session.found?.id) && (
              <View style={u.row}>
                <T>{session.found.name}</T>
                {button("Add friend", "add", session.found.id)}
              </View>
            )}
          <Label>Friends and requests · {session.people.length}</Label>
          {session.people.map((p) => (
            <View key={p.id} style={u.card}>
              <T face="title" size={22}>
                {p.name}
              </T>
              <T color={muted}>UID {p.id}</T>
              {p.status === "incoming" ? (
                button("Accept", "accept", p.id)
              ) : p.status === "sent" ? (
                <T>Request sent</T>
              ) : (
                (challenge(p.card) ?? <T>No shared defense yet.</T>)
              )}
              {button(
                p.status === "friend"
                  ? "Remove friend"
                  : p.status === "incoming"
                    ? "Decline"
                    : "Cancel request",
                "remove",
                p.id,
                true,
              )}
            </View>
          ))}
          <T>
            Share your saved fighter and its three moves with accepted friends.
            Edit this snapshot in Fight record. Results are local and
            unverified.
          </T>
          {button(
            session.shared
              ? "Update shared defense"
              : "Share defense with friends",
            "share",
          )}
        </>
      ) : endpoint ? (
        <>
          <T color={muted}>
            Find players by name or UID and challenge a friend’s saved fighter.
            This test account stays on this server. Your progress stays on this
            device.
          </T>
          <TextInput
            accessibilityLabel="Username"
            style={u.field}
            placeholder="Username"
            autoCapitalize="none"
            value={name}
            onChangeText={rename}
            placeholderTextColor={muted}
          />
          <TextInput
            accessibilityLabel="Password"
            style={u.field}
            secureTextEntry
            placeholder="Test password · 12+ characters"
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
      {locked && <T>Finish the current battle before starting a challenge.</T>}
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
      {code ? (challenge(code.trim()) ?? <T>Check the defense code.</T>) : null}
    </View>
  );
}
