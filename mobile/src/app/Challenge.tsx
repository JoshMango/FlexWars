import { PipSummary } from "./PipSummary";
import { PerkArt } from "./PerkArt";
import { shareCard } from "./card";
import React, { useEffect, useState } from "react";
import {
  View,
  Platform,
  Share,
  StyleSheet,
  TextInput,
  Linking,
  useWindowDimensions,
} from "react-native";
import { Arena } from "../arena/Arena";
import { OrbitPad, useOrbit } from "../arena/Orbit";
import { Fighter, rival } from "../characters/catalog";
import { Build, items, kit, maxHP, powerFor, Perk } from "../game/duel";
import { lessons } from "../game/lesson";
import {
  again,
  answerTour,
  buildOf,
  buyItem,
  challenge,
  costFor,
  levelUp,
  locked,
  pack,
  Snapshot,
  unpack,
} from "../game/challenge";
import { Button, T, Label, useTheme, Heading } from "./ui";
import { useFeedback, Bounce } from "./feedback";
import type { Screen } from "./Battle";
import type { Session } from "./Social";
import { ShareCode } from "./ShareCode";

const web = Platform.OS === "web";
const origin =
  web && location.protocol !== "file:"
    ? location.origin
    : process.env.EXPO_PUBLIC_GAME_URL?.replace(/\/$/, "");
export function linkId(url: string) {
  const path = url
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/^flexwars:\/\//, "/")
    .split(/[?#]/)[0];
  return path.startsWith("/c/") ? path.slice(3) : undefined;
}
export function Model({
  fighter,
  s,
  capture = false,
}: {
  capture?: boolean;
  fighter: Fighter;
  s: Screen["s"];
}) {
  const { light } = useTheme(),
    orbit = useOrbit(),
    { height } = useWindowDimensions();
  return (
    <View style={{ overflow: "hidden", borderRadius: 24 }}>
      <Arena
        fighters={[fighter, rival]}
        orbit={orbit.view}
        studio
        capture={capture}
        height={Math.max(130, Math.min(296, height * 0.31))}
        lite={s.settings.lite}
        reduced={s.settings.reduced}
        light={light}
      />
      {!s.settings.lite && (
        <View style={StyleSheet.absoluteFill}>
          <OrbitPad orbit={orbit} />
        </View>
      )}
    </View>
  );
}
export function Stats({ build }: { build: Build }) {
  const { accent, panel } = useTheme();
  return (
    <View
      style={{ backgroundColor: panel, borderRadius: 18, padding: 13, gap: 4 }}
    >
      <T color={accent} face="title" size={20}>
        Level {build.level} · {maxHP(build)} HP ·{" "}
        {build.perk ? items[build.perk].name : "No perk"}
      </T>
      <T>
        Basic {powerFor("basic", build)} · Skill {powerFor("skill", build)} ·
        Ultimate {powerFor("ultimate", build)}
      </T>
    </View>
  );
}
export function Upgrades({
  s,
  save,
  rematch,
}: { rematch?: () => void } & Screen) {
  const { u, muted, panel } = useTheme(),
    price = costFor(s.level);
  return (
    <>
      {web && !rematch ? (
        <PipSummary s={s} upgrade />
      ) : (
        <Stats build={buildOf(s)} />
      )}
      {s.level === 5 ? (
        <T>Maximum level reached. Try a different perk or move order.</T>
      ) : (
        <>
          {(!web || rematch) && (
            <>
              <Label>After upgrade</Label>
              <Stats build={{ ...buildOf(s), level: s.level + 1 }} />
            </>
          )}
          <T color={muted}>
            {s.points} Points available ·{" "}
            {s.points >= price
              ? s.points - price + " left after upgrade"
              : "Train for " + (price - s.points) + " more"}
          </T>
          <Button
            disabled={s.points < price}
            title={"Level up · " + price + " Points"}
            onPress={() => {
              save(rematch ? again(s, true) : levelUp(s));
              rematch?.();
            }}
          />
        </>
      )}
      {rematch ? (
        <Button
          title="Rematch without upgrade"
          color={panel}
          onPress={() => {
            save(again(s));
            rematch();
          }}
        />
      ) : (
        <View style={u.row}>
          <T color={muted}>
            {s.lifetime} earned · {s.lifetime - s.points} spent
          </T>
        </View>
      )}
    </>
  );
}
export function Items({
  s,
  save,
  shop = false,
  query = "",
}: Screen & { shop?: boolean; query?: string }) {
  const { panel, u, accent, muted } = useTheme();
  const filtered = (Object.keys(items) as Perk[]).filter((k) =>
    (items[k].name + " " + items[k].detail).toLowerCase().includes(query),
  );
  return (
    <>
      <T color={muted}>
        Equip one perk at a time. Changes apply to your next leveled duel.
      </T>
      {filtered.length === 0 && <T>No matching items.</T>}
      {filtered.map((k) => {
        const { cost, name, detail } = items[k],
          owned = s.perks.includes(k),
          active = s.equipped === k;
        return (
          <View
            key={k}
            style={[
              u.card,
              { borderColor: active ? accent : u.card.borderColor },
            ]}
          >
            {web ? (
              <View style={[u.row, { gap: 12 }]}>
                <PerkArt kind={k} />
                <View style={{ flex: 1, gap: 3 }}>
                  <T size={22} face="title">
                    {name}
                  </T>
                  <T>{detail}</T>
                </View>
              </View>
            ) : (
              <>
                <T face="title" size={22}>
                  {name}
                </T>
                <T>{detail}</T>
              </>
            )}
            {owned ? (
              <Button
                title={(active ? "Unequip " : "Equip ") + name}
                color={active ? accent : panel}
                onPress={() => save({ ...s, equipped: active ? undefined : k })}
              />
            ) : shop ? (
              <Button
                disabled={s.points < cost}
                title={"Buy " + name + " · " + cost + " Points"}
                onPress={() => save(buyItem(s, k))}
              />
            ) : (
              <T color={muted}>Shop · {cost} Points</T>
            )}
          </View>
        );
      })}
    </>
  );
}

type Page = Screen & { session?: Session; exit: () => void };
export function Send({ s, save, session, exit }: Page) {
  const { panel, u, muted, accent } = useTheme();
  const [message, say] = useState(""),
    [busy, wait] = useState(false);
  const snapshot = pack(s),
    recipe = JSON.stringify([snapshot, session?.id]);
  const [openedAt] = useState(Date.now);
  const link =
    s.shared?.recipe === recipe && (s.shared.expires ?? Infinity) > openedAt
      ? s.shared.url
      : undefined;
  async function publish(
    revoke = false,
    target = s.shared as { id: string; secret: string } | undefined,
  ) {
    if (busy) return;
    wait(true);
    say("");
    try {
      let preview;
      if (web && !revoke && !s.settings.lite)
        try {
          preview = shareCard(s.fighter.name, s.level);
        } catch {
          /* The link also works without an image. */
        }
      const res = await fetch(origin + "/invites" + (revoke ? "/revoke" : ""), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session ? { Authorization: "Bearer " + session.token } : {}),
        },
        body: JSON.stringify({
          snapshot,
          preview,
          id: target?.id,
          secret: target?.secret,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        say(data.message);
        return;
      }
      save((current) => ({
        ...current,

        ...(web && revoke && target
          ? {
              revoked: [
                ...(current.revoked ?? []),
                { id: target.id, secret: target.secret },
              ],
            }
          : {}),
        archived: revoke
          ? current.archived?.filter((x) => x.id !== target?.id)
          : [
              ...(current.archived ?? []),
              ...(current.shared && current.shared.id !== data.id
                ? [{ id: current.shared.id, secret: current.shared.secret }]
                : []),
            ],
        shared: revoke
          ? current.shared?.id === target?.id
            ? undefined
            : current.shared
          : {
              id: data.id,
              secret: data.secret,
              card: data.card,
              expires: data.expires,
              recipe,
              url: origin + "/c/" + data.id,
            },
      }));
      say(
        revoke
          ? "Link revoked."
          : "Anyone with this link can play this snapshot for 30 days.",
      );
    } catch {
      say("Link server unavailable. Use the offline defense code below.");
    } finally {
      wait(false);
    }
  }
  async function share(copy = false) {
    if (!link) return;
    try {
      if (web && copy) {
        await navigator.clipboard.writeText(link);
        say("Challenge link copied.");
      } else if (web)
        await navigator.share({
          title: "Can you beat " + s.fighter.name + "?",
          url: link,
        });
      else await Share.share({ message: link });
    } catch {
      say("Sharing canceled or unavailable. Select the link to copy it.");
    }
  }
  return (
    <View style={u.pad}>
      <Heading
        kicker="Your saved defense"
        title="Share challenge"
        close={exit}
      />
      <Model s={s} fighter={s.fighter} capture={web} />
      <T face="title" size={25}>
        Can you beat {s.fighter.name}?
      </T>
      <Stats build={buildOf(s)} />
      <T>{s.defense.plan.map((m) => kit[m].name).join("  →  ")}</T>
      <T color={muted}>
        Your current look, level and moves stay frozen for this challenge. Edit
        moves in Fight record.
      </T>
      {origin ? (
        <>
          {origin.startsWith("http:") && (
            <T color={accent}>
              {/localhost|127\.0\.0\.1/.test(origin)
                ? "Local test · Open in another browser on this PC."
                : "Local network · Use only on trusted Wi-Fi."}
            </T>
          )}
          {link ? (
            <>
              <TextInput
                accessibilityLabel="Challenge link"
                value={link}
                editable={false}
                selectTextOnFocus
                style={u.field}
              />
              {web && (
                <Button
                  title="Copy link"
                  icon="link"
                  onPress={() => void share(true)}
                />
              )}
              {(!web || !!navigator.share) && (
                <Button title="Share…" onPress={() => void share()} />
              )}
              {web && s.shared?.card && (
                <Button
                  title="Save Instagram card"
                  color={panel}
                  onPress={() => {
                    const a = document.createElement("a");
                    a.download = "FlexWars.png";
                    a.href = link.replace("/c/", "/cards/") + ".png";
                    a.click();
                  }}
                />
              )}
              {link.startsWith("https:") && (
                <Button
                  title="Share on Facebook"
                  onPress={() =>
                    void Linking.openURL(
                      "https://www.facebook.com/sharer/sharer.php?u=" +
                        encodeURIComponent(link),
                    )
                  }
                />
              )}
              <T color={muted}>
                Paste the link in a Facebook or Instagram message. Share only
                with people you choose.
              </T>
            </>
          ) : (
            <Button
              disabled={busy}
              title="Create challenge link"
              icon="link"
              onPress={() => void publish()}
            />
          )}
          {s.archived?.map((entry, i) => (
            <Button
              disabled={busy}
              key={entry.id}
              color={panel}
              title={
                "Revoke older link " + (i + 1) + " · " + entry.id.slice(-5)
              }
              onPress={() => void publish(true, entry)}
            />
          ))}
          {s.shared && (
            <Button
              disabled={busy}
              color={panel}
              title={link ? "Revoke link" : "Revoke previous link"}
              onPress={() => void publish(true)}
            />
          )}
        </>
      ) : (
        <T>
          Link sharing needs a configured server. Use this offline code in Fight
          record.
        </T>
      )}
      {!!message && <T accessibilityLiveRegion="polite">{message}</T>}
      {(!origin || message.includes("unavailable")) && (
        <ShareCode code={snapshot.card} />
      )}
    </View>
  );
}
export function Invite({
  s,
  save,
  id,
  session,
  exit,
  account,
  enter,
}: Page & { id: string; account: () => void; enter: () => void }) {
  const { u, panel, pink, muted } = useTheme();
  const [offline, cache] = useState(false);
  const [snapshot, set] = useState<Snapshot>(),
    [error, report] = useState(""),
    [attempt, retry] = useState(0),
    [replace, confirm] = useState(false);
  const conflict = locked(s) && s.journey?.id !== id;

  const issue =
    s.shared?.id === id || s.archived?.some((entry) => entry.id === id)
      ? "This is your own challenge. Send the link to a friend."
      : !/^[a-f0-9]{32}$/.test(id)
        ? "Invalid challenge link."
        : !origin
          ? "This build needs a challenge server. Open the link in your browser."
          : "";
  useEffect(() => {
    let active = true;
    if (s.journey?.id === id) {
      enter();
      return;
    }
    if (issue) return;
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 9000);
    fetch(origin + "/invites/" + id, {
      signal: abort.signal,
      headers: session ? { Authorization: "Bearer " + session.token } : {},
    })
      .then(async (r) => {
        const body = await r.json();
        if (!active) return;
        if (!r.ok || !unpack(body.snapshot)) {
          report(body.message || "Invalid challenge.");
          return;
        }
        cache(!!body.offline);
        set(body.snapshot);
        if (session && !conflict) {
          save(challenge(s, body.snapshot, id, false, web));
          enter();
        }
      })
      .catch(() => {
        if (active)
          report("Can't reach this defense. Check your connection and retry.");
      });
    return () => {
      active = false;
      clearTimeout(timer);
      abort.abort();
    };
  }, [id, issue, attempt, session, s, conflict, save, enter]);
  const enemy = snapshot && unpack(snapshot);
  return (
    <View style={u.pad}>
      <Heading
        title={enemy ? enemy.fighter.name + " challenges you" : "1v1 challenge"}
        kicker="FlexWars · Saved defense"
        close={exit}
      />
      {issue || error ? (
        <>
          <T color={pink}>{issue || error}</T>
          {!issue && (
            <Button
              title="Retry"
              onPress={() => {
                report("");
                retry(attempt + 1);
              }}
            />
          )}
          <Button title="Back to game" color={panel} onPress={exit} />
        </>
      ) : enemy && snapshot ? (
        <>
          <Model fighter={enemy.fighter} s={s} />
          <Stats build={snapshot.build} />
          <T color={muted}>
            Three turns. Read their next move, build energy, then unleash your
            Ultimate.{" "}
            {offline
              ? "Offline practice · Cached defense. Visibility may have changed."
              : "Local practice."}
          </T>
          {web && !offline && (
            <T color={muted}>
              Your opponent can replay your fighter and moves in their Defense
              Log.
            </T>
          )}
          {conflict && (
            <>
              <T>
                You have unfinished play. Starting this challenge will leave it.
              </T>
              <Button title="Resume previous game" onPress={exit} />
            </>
          )}
          <Button
            title={
              conflict
                ? replace
                  ? "Confirm new duel"
                  : "Leave previous game"
                : session
                  ? "Start duel"
                  : "Play as guest"
            }
            onPress={() => {
              if (conflict && !replace) {
                confirm(true);
                return;
              }
              save(
                challenge(
                  { ...s, battle: null, journey: undefined },
                  snapshot,
                  id,
                  offline,
                  web,
                ),
              );
              enter();
            }}
          />
          {!session &&
            !offline &&
            web &&
            (location.protocol === "https:" ||
              (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) &&
                location.port !== "4188")) && (
              <Button
                title="Sign in as guest"
                color={panel}
                onPress={account}
              />
            )}
        </>
      ) : (
        <T>Finding your challenger…</T>
      )}
    </View>
  );
}

export function Coach({
  s,
  save,
  finish,
  exit,
}: Screen & { finish: () => void; exit: () => void }) {
  const { u, accent, muted, panel, pink } = useTheme(),
    { sound } = useFeedback();
  const [hint, help] = useState(false);
  const j = s.journey;
  if (!j) return <Button title="Back to game" onPress={exit} />;
  const q = lessons.Trivia[j.index];
  return (
    <View style={u.pad}>
      <Heading
        title={q ? "Train for a rematch" : "Your rematch"}
        kicker={
          q ? "Trivia · " + (j.index + 1) + " / 3" : "Set complete · +30 Points"
        }
        close={exit}
      />
      <Model s={s} fighter={s.fighter} />
      {q ? (
        <Bounce key={j.index}>
          <View style={{ gap: 13 }}>
            <T color={accent}>
              {j.index * 10} Points pending · Earn 30 to finish
            </T>
            <T size={28} face="title">
              {q[0]}
            </T>
            <T color={hint ? pink : muted}>
              {hint ? "Try again · " : "Hint · "}
              {q[3]}
            </T>
            {(j.index === 1 ? [2, 1] : [1, 2]).map((i) => (
              <Button
                title={q[i]}
                key={i}
                color={hint && i === 1 ? accent : panel}
                onPress={() => {
                  if (i === 2) {
                    help(true);
                    sound("miss");
                    return;
                  }
                  help(false);
                  sound("reward");
                  save(answerTour(s, j.index));
                }}
              />
            ))}
          </View>
        </Bounce>
      ) : (
        <>
          <T>
            Face {s.battle?.enemy.fighter.name} again with the same defense.
          </T>
          <Upgrades s={s} save={save} rematch={finish} />
        </>
      )}
    </View>
  );
}
