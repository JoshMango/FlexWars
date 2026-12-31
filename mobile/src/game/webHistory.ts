import type { Save, Match } from "../data/profile";
import { invitation } from "../characters/catalog";
import { unpack, Snapshot } from "./challenge";
import { start, resolve } from "./duel";

export const attacked = (m: Match) =>
  m.mode === "local defense" || m.mode === "challenge";

export function recordWebMatch(previous: Save, next: Save): Save {
  const m = next.battle;
  if (!m?.log.at(-1)?.result) return next;
  const archived = previous.matches
    .slice(next.matches.length - 1)
    .filter(attacked);
  const match = { ...m, finishedAt: Date.now() };
  const s = {
    ...next,
    battle: match,
    matches: [match, ...next.matches.slice(1)],
  };
  if (archived.length)
    s.olderAttacks = [...archived, ...(s.olderAttacks ?? [])];
  if (match.origin && match.builds) {
    const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    s.reports = [...(s.reports ?? []), { key, match }];
  }
  return s;
}
export type Incoming = {
  key: string;
  time: number;
  name?: string;
  pair: [Snapshot, Snapshot];
};
export function rebuild(record: Incoming): Match {
  const [a, b] = record.pair,
    d = unpack(a),
    enemy = unpack(b);
  if (!d || !enemy) throw Error("Invalid replay");
  const match: Match = {
    id: 0,
    mode: "challenge",
    builds: [a.build, b.build],
    player: d.fighter,
    enemy,
    earned: false,
    opponent: record.name,
    finishedAt: record.time,
    log: [],
  };
  let stats = start(match.builds);
  for (let i = 0; i < 3; i++) {
    const turn = resolve(stats, [d.plan[i], enemy.plan[i]], i + 1);
    match.log.push(turn);
    if (turn.result) break;
    stats = turn.after;
  }
  return match;
}
export function packet(key: string, match: Match) {
  if (!match.builds) throw Error("Missing builds");
  return {
    ticket: key,
    invite: match.origin?.invite,
    profile: match.origin?.profile,
    defender: {
      card: invitation(match.enemy.fighter, match.enemy.plan),
      build: match.builds[1],
    },
    attacker: {
      rules: "pip.v2",
      card: invitation(
        { ...match.player, form: "Pip" },
        match.log.map((t) => t.actions[0]),
      ),
      build: match.builds[0],
      lifetime: 0,
    },
  };
}
