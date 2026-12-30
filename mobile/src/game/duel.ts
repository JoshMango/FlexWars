export const kit = {
  basic: { name: "Basic Attack", power: 3, block: 0, energy: 2 },
  skill: { name: "Skill", power: 2, block: 4, energy: 2 },
  ultimate: { name: "Ultimate", power: 7, block: 0, energy: -4 },
} as const;
export type Move = keyof typeof kit;
export const moves = Object.keys(kit) as Move[];
export const vesper: Move[] = ["basic", "basic", "ultimate"];
export const initial = () => ({
  hp: 12,
  energy: 0,
  cooldown: 0,
  reversal: true,
});
export const items = {
  heart: {
    name: "Pear heart",
    detail: "Start each duel with 2 extra HP.",
    cost: 20,
  },
  guard: {
    name: "Shell guard",
    detail: "Block 1 extra damage on the first hit.",
    cost: 15,
  },
  rescue: {
    name: "Last light",
    detail: "Starting a round at 6 HP or less blocks 2 extra damage once.",
    cost: 25,
  },
};
export type Perk = keyof typeof items;
export type Build = { level: number; perk?: Perk };
export const maxHP = (b?: Build) =>
  11 + (b?.level ?? 1) + (b?.perk === "heart" ? 2 : 0);
export const powerFor = (m: Move, b?: Build) =>
  kit[m].power +
  (m === "basic" && b && b.level >= 2 ? 1 : 0) +
  (m === "skill" && b && b.level >= 4 ? 1 : 0) +
  (m === "ultimate" && b && b.level >= 5 ? 1 : 0);
export type Stats = ReturnType<typeof initial> & {
  build?: Build;
  used?: boolean;
};
export type Pair<T> = [T, T];
export const start = (builds?: Pair<Build>): Pair<Stats> =>
  builds
    ? (builds.map((build) => ({
        ...initial(),
        build,
        hp: maxHP(build),
      })) as Pair<Stats>)
    : [initial(), initial()];
export function legal(s: Stats, m: Move) {
  return (
    moves.includes(m) &&
    s.hp > 0 &&
    s.energy + kit[m].energy >= 0 &&
    !(m === "skill" && s.cooldown)
  );
}
export function planValid(plan: Move[]) {
  let state = initial();
  return (
    plan.length === 3 &&
    plan.every((m) => {
      if (!legal(state, m)) return false;
      state = advance(state, m, 0, false);
      return true;
    })
  );
}
function advance(s: Stats, m: Move, loss: number, trigger: boolean): Stats {
  return {
    ...s,
    hp: Math.max(0, s.hp - loss),
    energy: Math.min(4, s.energy + kit[m].energy),
    cooldown: m === "skill" ? 1 : 0,
    reversal: s.reversal && !trigger,
  };
}
export type Round = ReturnType<typeof resolve>;
export function resolve(
  before: Pair<Stats>,
  actions: Pair<Move>,
  round: number,
) {
  if (
    !Number.isInteger(round) ||
    round < 1 ||
    round > 3 ||
    !legal(before[0], actions[0]) ||
    !legal(before[1], actions[1])
  )
    throw Error("Illegal round");
  function hit(i: number) {
    const incoming = powerFor(actions[1 - i], before[1 - i].build);
    const perk = before[i].used ? undefined : before[i].build?.perk;
    const bonus =
      perk === "guard" ? 1 : perk === "rescue" && before[i].hp <= 6 ? 2 : 0;
    const blocked = Math.min(kit[actions[i]].block + bonus, incoming);
    return {
      ...(bonus && blocked > kit[actions[i]].block ? { perk } : {}),
      blocked,
      damage: incoming - blocked,
      counter: before[i].reversal && incoming === blocked ? 2 : 0,
    };
  }
  const hits: Pair<ReturnType<typeof hit>> = [hit(0), hit(1)];
  const next = (i: number) =>
    advance(
      before[i],
      actions[i],
      hits[i].damage + hits[1 - i].counter,
      !!hits[i].counter,
    );
  const after: Pair<Stats> = [next(0), next(1)];
  hits.forEach((hit, i) => {
    if (hit.perk) after[i].used = true;
  });
  const [a, b] = after;
  const result =
    round === 3 || !a.hp || !b.hp
      ? a.hp === b.hp
        ? ("Draw" as const)
        : a.hp > b.hp
          ? ("Victory" as const)
          : ("Defeat" as const)
      : null;
  return { round, before, actions, hits, after, result };
}
export function replay(actions: Pair<Move>[]) {
  const log: Round[] = [];
  for (const pair of actions) {
    const last = log[log.length - 1];
    if (last?.result) throw Error("Already finished");
    log.push(resolve(last?.after ?? start(), pair, log.length + 1));
  }
  return log;
}
