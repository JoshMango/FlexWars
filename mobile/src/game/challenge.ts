import { Defense, invitation, parseInvite } from "../characters/catalog";
import { Save, Match, Streak, fight } from "../data/profile";
import { Build, Perk, items } from "./duel";

export type Snapshot = {
  rules: "pip.v2";
  card: string;
  build: Build;
  lifetime: number;
  owner?: string;
};
export type Journey = {
  id: string;
  snapshot: Snapshot;
  stage: "first" | "quiz" | "upgrade" | "second" | "design";
  index: number;
  first?: Match;
  receipt?: number;
  upgrade?: number;
  offline?: boolean;
};

const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
function normalizeStreak(raw: unknown): Streak | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const count = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  const day = (v: unknown) =>
    typeof v === "string" && dayPattern.test(v) ? v : "";
  const lastDay = day(r.lastDay);
  const days = lastDay ? count(r.days) : 0;
  const bestDays = Math.max(days, count(r.bestDays));
  const answers = count(r.answers);
  const bestAnswers = Math.max(answers, count(r.bestAnswers));
  const bonusDay = day(r.bonusDay);
  return {
    days,
    bestDays,
    lastDay,
    answers,
    bestAnswers,
    ...(bonusDay ? { bonusDay } : {}),
  };
}
export function migrate(data: unknown): Save {
  const s = data as Save & { gold?: number; xp?: number };
  if (s.version !== 1 || (s.schema && s.schema !== 2))
    throw Error("Unknown save format");
  if (s.schema === 2) {
    if (s.streak === undefined) return s;
    const streak = normalizeStreak(s.streak);
    if (!streak) {
      const rest = { ...s };
      delete rest.streak;
      return rest;
    }
    return { ...s, streak };
  }
  const receipts = s.receipts.map((r) => ({
    ...r,
    points: r.score * 10,
    lifetime: r.score * 10,
  }));
  const lifetime = receipts.reduce((total, r) => total + r.points, 0);
  return {
    ...s,
    schema: 2,
    revision: 0,
    level: 1,
    perks: [],
    completed: [],
    receipts,
    lifetime,
    points: Math.min(lifetime, Math.max(0, (s.gold ?? 0) * 2)),
    intro:
      s.intro === "rematch"
        ? "rematch"
        : s.intro === true &&
          !s.battle &&
          !s.receipts.length &&
          !s.registeredHere &&
          !s.matches.length,
    fighter: { ...s.fighter, form: "Pip" },
    settings: { ...s.settings, light: s.settings.light ?? true },
  };
}
export function landing(s: Save, id?: string) {
  if (id !== undefined) return "Invite";
  if (s.journey?.stage === "design") return "Shop";
  if (s.journey?.stage === "quiz" || s.journey?.stage === "upgrade")
    return "Coach";
  return s.intro ? "Tutorial" : "Battle";
}
export const costFor = (level: number) => level * 30;
export function levelUp(s: Save): Save {
  const cost = costFor(s.level);
  if (s.level >= 5 || s.points < cost) return s;
  return { ...s, level: s.level + 1, points: s.points - cost };
}
export function buyItem(s: Save, perk: Perk): Save {
  if (
    !Object.hasOwn(items, perk) ||
    s.perks.includes(perk) ||
    s.points < items[perk].cost
  )
    return s;
  return {
    ...s,
    points: s.points - items[perk].cost,
    perks: [...s.perks, perk],
    equipped: perk,
  };
}
export function buildOf(s: Save): Build {
  return {
    level: s.level,
    perk: s.equipped && s.perks.includes(s.equipped) ? s.equipped : undefined,
  };
}
export function pack(s: Save): Snapshot {
  return {
    rules: "pip.v2",
    card: invitation({ ...s.fighter, form: "Pip" }, s.defense.plan),
    build: buildOf(s),
    lifetime: s.lifetime,
  };
}
export function unpack(x: Snapshot): Defense | null {
  if (
    !x ||
    x.rules !== "pip.v2" ||
    typeof x.card !== "string" ||
    !x.build ||
    !Number.isInteger(x.build.level) ||
    x.build.level < 1 ||
    x.build.level > 5 ||
    (x.build.perk !== undefined && !Object.hasOwn(items, x.build.perk)) ||
    !Number.isSafeInteger(x.lifetime) ||
    x.lifetime < 0
  )
    return null;
  const d = parseInvite(x.card);
  return d?.fighter.form === "Pip" ? d : null;
}
export function locked(s: Save) {
  return !!(
    s.journey ||
    (s.battle?.log.length && !s.battle.log.at(-1)?.result)
  );
}
export function versus(s: Save, defense: Snapshot): Match {
  const d = unpack(defense);
  if (!d) throw Error("Invalid defense");
  return {
    ...fight(s, d),
    mode: "challenge",
    builds: [buildOf(s), { ...defense.build }],
  };
}
export function challenge(
  s: Save,
  snapshot: Snapshot,
  id: string,
  offline = false,
  webLink = false,
): Save {
  if (locked(s) || !unpack(snapshot)) return s;
  return {
    ...s,
    intro: false,
    battle: {
      ...versus(s, snapshot),
      ...(webLink && !offline ? { origin: { invite: id } } : {}),
    },
    journey: s.completed.includes(id)
      ? undefined
      : { id, snapshot, stage: "first", index: 0, offline },
  };
}
export function answerTour(s: Save, index: number): Save {
  const j = s.journey;
  if (
    !j ||
    j.stage !== "quiz" ||
    index !== j.index ||
    j.receipt ||
    s.completed.includes(j.id)
  )
    return s;
  if (index < 2) return { ...s, journey: { ...j, index: index + 1 } };
  const receipt = s.receipts.length + 1;
  return {
    ...s,
    journey: { ...j, receipt, index: 3, stage: "upgrade" },
    completed: [...s.completed, j.id],
    lifetime: s.lifetime + 30,
    points: s.points + 30,
    receipts: [
      { id: receipt, mode: "Trivia", score: 3, points: 30, lifetime: 30 },
      ...s.receipts,
    ],
  };
}
export function again(s: Save, upgrade = false): Save {
  const j = s.journey;
  if (j?.stage !== "upgrade") return s;
  const next = upgrade ? levelUp(s) : s;
  if (upgrade && next === s) return s;
  return {
    ...next,
    journey: {
      ...j,
      stage: "second",
      upgrade: upgrade ? next.level : undefined,
      first: s.battle ?? undefined,
    },
    battle: { ...versus(next, j.snapshot), origin: s.battle?.origin },
  };
}
