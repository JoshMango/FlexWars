import type { Journey } from "../game/challenge";
import type { Build, Perk } from "../game/duel";
import type { Lesson } from "../game/lesson";
import { Defense, Fighter, rival, starter } from "../characters/catalog";
import { Move, Pair, resolve, Round, start, vesper } from "../game/duel";
import { answer, begin, Mode, SetState } from "../training/sets";
export type Match = {
  id: number;
  origin?: { invite?: string; profile?: string; user?: string };
  opponent?: string;
  finishedAt?: number;
  mode: "exhibition" | "local defense" | "challenge" | "practice";
  builds?: Pair<Build>;
  player: Fighter;
  enemy: Defense;
  log: Round[];
  earned: boolean;
};
type Receipt = {
  id: number;
  score: number;
  mode: Mode | Lesson;
  lifetime: number;
  points: number;
};
export type Save = {
  version: 1;
  schema: 2;
  level: number;
  perks: Perk[];
  equipped?: Perk;
  journey?: Journey;
  completed: string[];
  invitedBy?: string;
  olderAttacks?: Match[];
  revoked?: { id: string; secret: string }[];
  reports?: { key: string; match: Match }[];
  archived?: { id: string; secret: string }[];
  shared?: {
    card?: boolean;
    expires?: number;
    id: string;
    secret: string;
    recipe: string;
    url: string;
  };
  pieces?: string[];
  revision: number;
  guest: string;
  owned?: number[];
  // Local launch preference only. Social always requires a valid session.
  registeredHere?: boolean;
  intro?: boolean | "rematch";
  fighter: Fighter;
  defense: Defense;
  previousDefenses?: Defense[];
  inbox?: { code: string; match: Match }[];
  train: SetState | null;
  receipts: Receipt[];
  lifetime: number;
  points: number;
  crown: boolean;
  shadesOwned?: boolean;
  wins?: number;
  matches: Match[];
  battle: Match | null;
  settings: {
    light?: boolean;
    fast: boolean;
    reduced: boolean;
    mute: boolean;
    lite: boolean;
  };
};
export function fresh(): Save {
  return {
    version: 1,
    schema: 2,
    level: 1,
    perks: [],
    completed: [],
    revision: 0,
    intro: true,
    guest: "Guest-" + Math.random().toString(36).slice(2, 7),
    fighter: starter,
    defense: {
      rules: "duel.v1",
      fighter: starter,
      plan: ["skill", "basic", "ultimate"],
    },
    train: null,
    receipts: [],
    lifetime: 0,
    points: 0,
    crown: false,
    matches: [],
    battle: null,
    settings: {
      light: true,
      fast: false,
      reduced: false,
      mute: false,
      lite: false,
    },
  };
}
export function fight(s: Save, d?: Defense): Match {
  return {
    id: (s.matches[0]?.id ?? 0) + 1,
    mode: d ? "local defense" : "exhibition",
    player: s.fighter,
    enemy: d ?? { rules: "duel.v1", fighter: rival, plan: vesper },
    log: [],
    earned: false,
  };
}
export function act(s: Save, m: Match, move: Move): Save {
  if (
    m.id <= (s.matches[0]?.id ?? 0) ||
    m.log.length !== (s.battle?.id === m.id ? s.battle.log.length : 0)
  )
    return s;
  const i = m.log.length;
  const pair: Pair<Move> = [move, m.enemy.plan[i]];
  const r = resolve(m.log[i - 1]?.after ?? start(m.builds), pair, i + 1);
  const earned = !!r.result && !s.crown && m.mode === "exhibition";
  const next = { ...m, earned, log: [...m.log, r] };
  return {
    ...s,
    crown: s.crown || earned,
    wins: (s.wins ?? 0) + Number(r.result === "Victory"),
    battle: next,
    matches: r.result ? [next, ...s.matches].slice(0, 50) : s.matches,
  };
}
export function train(s: Save, mode: Mode, now: number): Save {
  const id = s.receipts.filter((r) => r.mode === mode).length;
  return { ...s, train: begin(mode, id, now) };
}
export function submit(s: Save, value: number, now: number): Save {
  if (!s.train) return s;
  const t = answer(s.train, value, now);
  if (t === s.train) return s;
  if (t.index !== 2) return { ...s, train: t };
  const { score, mode } = t;
  const lifetime = score * 10,
    points = score * 10;
  return {
    ...s,
    lifetime: s.lifetime + lifetime,
    points: s.points + points,
    train: t,
    receipts: [
      { id: s.receipts.length + 1, score, mode, lifetime, points },
      ...s.receipts,
    ],
  };
}
export function nextTask(s: Save, now: number): Save {
  const t = s.train;
  if (!t || t.pick === null) return s;
  return {
    ...s,
    train:
      t.index === 2
        ? null
        : {
            ...t,
            pick: null,
            index: t.index + 1,
            show: t.mode === "Memory",
            deadline: t.mode === "Quick" ? now + 20000 : null,
          },
  };
}
export function buyShades(s: Save): Save {
  if (s.shadesOwned || s.points < 30) return s;
  return {
    ...s,
    shadesOwned: true,
    points: s.points - 30,
    fighter: { ...s.fighter, shades: true },
  };
}
export function badges(s: Save) {
  return [
    ["First bell", s.crown],
    ["Flawless focus", s.receipts.some((r) => r.score === 3)],
    ["Arena ace", (s.wins ?? 0) > 0],
  ] as const;
}
