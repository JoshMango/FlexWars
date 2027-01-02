import React, { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import type { Save, Match } from "../data/profile";
import { attacked, packet, rebuild, Incoming } from "../game/webHistory";
import type { Session } from "./Social";
import type { Screen } from "./Battle";
import { Icon, T, Button, useTheme } from "./ui";
import { Pressable } from "./feedback";
import { Portrait } from "./Catalog";

function request(route: string, body: unknown, token?: string) {
  return fetch("/invites/" + route, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    keepalive: route === "report",
  });
}

// Retry interrupted deliveries. Each finished challenge has one idempotent ticket.
export function useReports(s: Save, save: Screen["save"], session?: Session) {
  const pending = s.reports?.find(
    (entry) =>
      !entry.match.origin?.user || entry.match.origin.user === session?.id,
  );
  const token = session?.token;
  useEffect(() => {
    if (!pending || Platform.OS !== "web" || location.protocol === "file:")
      return;
    let active = true;
    const send = async () => {
      try {
        const r = await request(
          "report",
          packet(pending.key, pending.match),
          token,
        );
        if (active && (r.ok || [400, 403, 409, 410].includes(r.status))) {
          save((latest) => ({
            ...latest,
            reports: latest.reports?.filter((x) => x.key !== pending.key),
          }));
        }
      } catch {
        /* A reload or network recovery can retry with the same ticket. */
      }
    };
    void send();
    window.addEventListener("online", send);
    return () => {
      active = false;
      window.removeEventListener("online", send);
    };
  }, [pending, save, token]);
}

type Row = { key: string; match: Match };

function readSeen(key: string): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value)
      ? value.filter((x) => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}
export function useDefenses(
  s: Save,
  session: Session | undefined,
  viewing: boolean,
) {
  const key = "flexwars.seen." + (session?.id ?? "guest");
  const [seen, mark] = useState<{ key: string; ids: string[] }>(() => ({
    key,
    ids: Platform.OS === "web" ? readSeen(key) : [],
  }));
  const [feed, update] = useState<{ key: string; rows: Row[]; error: string }>({
    key,
    rows: [],
    error: "",
  });
  const [refresh, reload] = useState(0);
  const token = session?.token;
  const online =
    Platform.OS === "web" &&
    location.protocol !== "file:" &&
    !!(token || s.shared || s.archived?.length || s.revoked?.length);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const sync = () => mark({ key, ids: readSeen(key) });
    const change = (e: StorageEvent) => {
      if (e.key === key) sync();
    };
    const retry = () => {
      if (!document.hidden) reload((n) => n + 1);
    };
    sync();
    window.addEventListener("storage", change);
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      window.removeEventListener("storage", change);
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [key]);
  useEffect(() => {
    if (!online) return;
    let active = true;
    const load = async () => {
      const links = [
        ...(s.shared ? [s.shared] : []),
        ...(s.archived ?? []),
        ...(s.revoked ?? []),
      ].map(({ id, secret }) => ({ id, secret }));
      const result = new Map<string, Row>();
      do {
        const response = await request(
          "history",
          { links: links.splice(0, 200) },
          token,
        );
        if (!response.ok) throw Error();
        const data: { records: Incoming[] } = await response.json();
        for (const entry of data.records)
          result.set(entry.key, { key: entry.key, match: rebuild(entry) });
      } while (links.length);

      if (active)
        update({
          key,
          rows: [...result.values()].sort(
            (a, b) => b.match.finishedAt! - a.match.finishedAt!,
          ),
          error: "",
        });
    };
    void load().catch(() => {
      if (active)
        update((prev) => ({
          key,
          rows: prev.key === key ? prev.rows : [],
          error: "Couldn’t refresh defenses. Check your connection and retry.",
        }));
    });
    return () => {
      active = false;
    };
  }, [online, token, key, viewing, refresh, s.shared, s.archived, s.revoked]);
  const rows: Row[] = [
    ...(online && feed.key === key ? feed.rows : []),
    ...(s.inbox ?? []).map(({ code, match }) => ({ key: code, match })),
  ];
  const ids = new Set(seen.key === key ? seen.ids : []);
  function opened(id: string) {
    const next = [...new Set([...ids, ...readSeen(key), id])];
    mark({ key, ids: next });
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* keep the badge updated in memory */
    }
  }
  return {
    online,
    rows,
    opened,
    ids,
    unread: rows.filter((r) => !ids.has(r.key)).length,
    status: online && feed.key === key ? feed.error : "",
    retry: () => reload((n) => n + 1),
  };
}
export function History({
  s,
  feed,
  defense,
  play,
}: {
  s: Save;
  feed: ReturnType<typeof useDefenses>;
  defense: boolean;
  play: (m: Match) => void;
}) {
  const { u, accent, muted, panel, ink, pink, training } = useTheme();
  const rows: Row[] = defense
    ? feed.rows
    : [...s.matches.filter(attacked), ...(s.olderAttacks ?? [])].map(
        (match) => ({ match, key: String(match.id) }),
      );
  return (
    <View style={u.pad}>
      <View style={u.row}>
        <T face="title" size={30}>
          {defense ? "Defenses" : "Attacks"}
        </T>
        {defense && feed.online && (
          <Button title="Refresh" color={panel} onPress={feed.retry} />
        )}
      </View>
      <T color={muted}>
        {defense
          ? "Duels against your shared Pip, including imported results."
          : "Duels you started against other players. Bot battles are in Fight record."}
      </T>
      {defense && !!feed.status && <T color={pink}>{feed.status}</T>}
      {defense && feed.unread > 0 && (
        <T face="title" color={accent} size={19}>
          While you were away · {feed.unread} new
        </T>
      )}
      {!rows.length && (
        <View style={[u.card, { paddingVertical: 33, alignItems: "center" }]}>
          <Icon id={defense ? "skill" : "Battle"} color={accent} size={34} />
          <T face="title" size={23}>
            {defense ? "No defenses yet" : "No attacks yet"}
          </T>
          <T color={muted} style={{ textAlign: "center" }}>
            {defense
              ? "Share a challenge from Battle. For offline codes, import the result in Fight record."
              : "Choose a friend or public opponent in Battle, or open a challenge link."}
          </T>
        </View>
      )}
      {rows.map(({ key, match: m }) => {
        const unread = defense && !feed.ids.has(key);
        const f = m.enemy.fighter,
          end = m.log.at(-1)!;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={
              "Replay " +
              (defense ? "defense" : "attack") +
              " against " +
              f.name
            }
            onPress={() => {
              if (unread) feed.opened(key);
              play(m);
            }}
            style={[
              u.card,
              u.row,
              unread && { backgroundColor: training, borderColor: accent },
              { paddingHorizontal: 8, gap: 5 },
            ]}
          >
            <View
              style={{
                width: 58,
                alignItems: "center",
                transform: [{ scale: 0.75 }],
              }}
            >
              <Portrait
                index={f.outfit?.Head ?? 0}
                plain={f.outfit?.Head === undefined}
                coat={f.coat}
              />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              {unread && (
                <T color={accent} face="title" size={13}>
                  NEW DEFENSE
                </T>
              )}
              <T face="title" size={21}>
                {m.opponent ? m.opponent + " · " : ""}
                {f.name}
              </T>
              <T
                color={
                  end.result === "Victory"
                    ? accent
                    : end.result === "Defeat"
                      ? pink
                      : ink
                }
              >
                {end.result} · {end.after[0].hp} – {end.after[1].hp} HP
              </T>
              <T size={13} color={muted}>
                {m.finishedAt
                  ? new Date(m.finishedAt).toLocaleString()
                  : m.id
                    ? "Duel " + m.id
                    : "Imported result"}
              </T>
            </View>
            <Icon id="play" color={accent} />
          </Pressable>
        );
      })}
      <T color={muted} size={13}>
        Local practice · Replays are unverified.
      </T>
    </View>
  );
}
