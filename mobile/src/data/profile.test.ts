import {
  buyShades,
  act,
  fight,
  fresh,
  train,
  nextTask,
  submit,
  Save,
} from "./profile";
import { invitation, parseInvite, starter } from "../characters/catalog";
import { tasks, packs } from "../training/sets";
test("reviewed pack and 300 generated sets", () => {
  expect(
    new Set(
      Object.values(packs)
        .flat()
        .map((row) => row[0]),
    ).size,
  ).toBe(24);
  for (let i = 0; i < 100; i++)
    for (const mode of ["Chill", "Memory", "Quick"] as const) {
      const set = tasks(mode, i);
      expect(set).toHaveLength(3);
      for (const item of set) {
        expect(item.why.length).toBeGreaterThan(12);
        const answer = item.options[item.answer];
        expect(item.options.filter((o) => o === answer)).toHaveLength(1);
        if (mode === "Memory") expect(answer).toBe(item.flash);
      }
    }
});
const restore = (s: Save): Save => JSON.parse(JSON.stringify(s));
test.each([true, false])(
  "either order, restart & double taps (%s)",
  (first) => {
    let s = fresh();
    function match() {
      const m = fight(s);
      s = act(s, m, "skill");
      expect(act(s, m, "skill")).toBe(s);
      s = restore(s);
      s = act(s, s.battle!, "basic");
      const before = s.battle!;
      s = act(s, before, "ultimate");
      expect(act(s, before, "ultimate")).toBe(s);
    }
    if (first) match();
    s = train(s, "Quick", 100);
    for (let i = 0; i < 3; i++) {
      const v = s.train!.items[i].answer;
      s = restore(submit(s, v, 101));
      expect(submit(s, v, 102)).toBe(s);
      s = nextTask(s, 103);
    }
    if (!first) match();
    match();
    expect(s.matches.map((x) => x.earned)).toEqual([false, true]);
    expect([s.lifetime, s.points, s.receipts.length]).toEqual([30, 30, 1]);
  },
);
test("timeout, mistakes and chill", () => {
  const s = train(fresh(), "Quick", 0);
  expect(submit(s, s.train!.items[0].answer, 20000).train?.pick).toBe(-1);
  expect(train(s, "Chill", 100).train?.deadline).toBeNull();
});
test("frozen defense survives edits and rejects illegal kits", () => {
  const s = fresh(),
    code = invitation(starter, s.defense.plan);
  const d = parseInvite(code)!;
  expect(d).toEqual(s.defense);
  expect(parseInvite("FW1-%")).toBeNull();
  expect(parseInvite(code.replace("skill", "ultimate"))).toBeNull();
  expect(parseInvite(code.replace("Pip", "<script>"))).toBeNull();
  let p = act(s, fight(s, d), "basic");
  p = act(p, p.battle!, "basic");
  p = act(p, p.battle!, "ultimate");
  expect(p.crown).toBe(false);
});
test("points can only buy the same item once", () => {
  const s = fresh();
  expect(buyShades(s)).toBe(s);
  const owned = restore(buyShades({ ...s, points: 30 }));
  expect(owned.points).toBe(0);
  expect(owned.fighter.shades).toBe(true);
  expect(buyShades(owned)).toBe(owned);
  expect(
    parseInvite(invitation(owned.fighter, s.defense.plan))?.fighter,
  ).toEqual(owned.fighter);
});
