import { act, fresh, Save } from "../data/profile";
import { start, resolve } from "./duel";
import {
  migrate,
  levelUp,
  buyItem,
  pack,
  challenge,
  answerTour,
  again,
  landing,
} from "./challenge";
test("one-time migration keeps spending, history and retired bodies out of new matches", () => {
  const old = {
    ...fresh(),
    schema: undefined,
    xp: 30,
    gold: 5,
    fighter: { ...fresh().fighter, form: "Animal" as const },
    receipts: [{ id: 1, score: 3, mode: "Quick" as const, xp: 30, gold: 15 }],
  };
  const s = migrate(old);
  expect([s.points, s.lifetime, s.fighter.form, s.intro]).toEqual([
    10,
    30,
    "Pip",
    false,
  ]);
  expect(migrate(s)).toEqual(s);
  expect(landing(fresh(), "abc")).toBe("Invite");
  expect(landing(fresh())).toBe("Tutorial");
  expect(landing(s)).toBe("Battle");
});
test("same defense, two real duels, one set, one upgrade", () => {
  const host = fresh(),
    snapshot = pack(host);
  let s: Save = challenge(fresh(), snapshot, "test");
  const snapshotPlan = host.defense.plan;
  host.fighter = { ...host.fighter, name: "New" };
  for (const m of snapshotPlan) s = act(s, s.battle!, m);
  expect(s.battle!.log[2].result).toBe("Draw");
  expect(s.points).toBe(0);
  expect(answerTour(s, 0)).toBe(s);
  s = { ...s, journey: { ...s.journey!, stage: "quiz" } };
  for (let i = 0; i < 3; i++) s = answerTour(s, i);
  expect(s.points).toBe(30);
  expect(answerTour(s, 2)).toBe(s);
  s = levelUp(s);
  expect(levelUp(s)).toBe(s);
  s = again(s);
  for (const m of snapshotPlan) s = act(s, s.battle!, m);
  expect(s.battle!.enemy.fighter.name).toBe("Pip");
  expect(s.battle!.log[0].before[0].hp).toBe(13);
  expect(s.battle!.log[1].hits[1].damage).toBe(4);
  expect([s.points, s.lifetime, s.receipts.length]).toEqual([0, 30, 1]);
  expect(s.battle!.log.at(-1)!.result).toBe("Victory");
});
test("single perk and level limits", () => {
  let s = fresh();
  expect(buyItem(s, "heart")).toBe(s);
  s = buyItem({ ...s, points: 999 }, "heart");
  expect(buyItem(s, "heart")).toBe(s);
  for (let i = 0; i < 8; i++) s = levelUp(s);
  expect(s.level).toBe(5);
  expect(levelUp(s)).toBe(s);
  const pair = start([
    { level: 1, perk: "guard" },
    { level: 1, perk: "heart" },
  ]);
  expect(pair[1].hp).toBe(14);
  const r = resolve(pair, ["basic", "basic"], 1);
  expect(r.hits[0].blocked).toBe(1);
  expect(resolve(r.after, ["basic", "basic"], 2).hits[0].blocked).toBe(0);
});

test("critical shield and rejection of out-of-range snapshots", () => {
  const pair = start([{ level: 1, perk: "rescue" }, { level: 2 }]);
  pair[0].hp = 6;
  const r = resolve(pair, ["basic", "basic"], 2);
  expect(r.hits[0].blocked).toBe(2);
  expect(resolve(r.after, ["basic", "basic"], 3).hits[0].blocked).toBe(0);
  const s = fresh();
  expect(challenge(s, { ...pack(s), build: { level: 6 } }, "tamper")).toBe(s);
  const playing = challenge(s, pack(s), "one");
  expect(challenge(playing, pack(s), "two")).toBe(playing);
});
