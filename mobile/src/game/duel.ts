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
export type Stats = ReturnType<typeof initial>;
export type Pair<T> = [T, T];
export const start = (): Pair<Stats> => [initial(), initial()];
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
    const incoming = kit[actions[1 - i]].power;
    const blocked = Math.min(kit[actions[i]].block, incoming);
    return {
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
