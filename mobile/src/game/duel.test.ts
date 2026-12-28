import {
  legal,
  moves,
  planValid,
  replay,
  resolve,
  start,
  vesper,
  Move,
} from "./duel";
const play = (plan: Move[]) => replay(plan.map((m, i) => [m, vesper[i]]));
test("fresh state, costs, guard and one round cooldown", () => {
  const s = start();
  expect(legal(s[0], "ultimate")).toBe(false);
  expect(() => resolve(s, ["ultimate", "basic"], 1)).toThrow();
  const [one, two, three] = play(["skill", "basic", "ultimate"]);
  expect(one.after[0]).toEqual({
    hp: 12,
    energy: 2,
    cooldown: 1,
    reversal: false,
  });
  expect(one.after[1].hp).toBe(8);
  expect(legal(one.after[0], "skill")).toBe(false);
  expect(two.after[0].energy).toBe(4);
  expect(three.after.map((x) => x.hp)).toEqual([2, 0]);
  expect(three.result).toBe("Victory");
  expect(s).toEqual(start());
});
test("simultaneous KO, defeat, guard through ultimate", () => {
  expect(play(vesper)[2].result).toBe("Draw");
  expect(play(["basic", "basic", "basic"])[2].result).toBe("Defeat");
  const r = play(["basic", "basic", "skill"])[2];
  expect(r.hits[0]).toEqual({ blocked: 4, damage: 3, counter: 0 });
  expect(r.result).toBe("Defeat");
  expect(() => play([...vesper, "basic"])).toThrow();
});
test("Reversal cannot fire twice", () => {
  const log = replay([
    ["skill", "skill"],
    ["basic", "basic"],
    ["skill", "basic"],
  ]);
  expect(log[0].after.map((s) => s.hp)).toEqual([10, 10]);
  expect(log[2].hits[0].counter).toBe(0);
});
test("all legal plans mirror fairly and reproduce exactly", () => {
  const plans = moves
    .flatMap((a) => moves.flatMap((b) => moves.map((c) => [a, b, c])))
    .filter(planValid);
  expect(plans).toContainEqual(vesper);
  for (const a of plans)
    for (const b of plans) {
      const rounds = replay(a.map((m, i) => [m, b[i]]));
      const other = replay(b.map((m, i) => [m, a[i]]));
      expect(rounds[2].after).toEqual(other[2].after.reverse());
      expect(rounds).toEqual(replay(rounds.map((r) => r.actions)));
    }
});
