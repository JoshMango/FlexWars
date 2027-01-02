import {
  activeDailyStreak,
  buyShades,
  act,
  fight,
  fresh,
  localDay,
  train,
  nextTask,
  submit,
  Save,
} from "./profile";
import { migrate } from "../game/challenge";
import { invitation, parseInvite, starter } from "../characters/catalog";
import { tasks, packs } from "../training/sets";
test("reviewed pack and 300 generated sets", () => {
  expect(
    new Set(
      Object.values(packs)
        .flat()
        .map((row) => row[0]),
    ).size,
  ).toBe(48);
  expect(Object.keys(packs)).toHaveLength(8);
  expect(
    new Set(Array.from({ length: 48 }, (_, i) => tasks("Quick", i)[0].prompt))
      .size,
  ).toBe(48);
  for (const rows of Object.values(packs))
    for (const [, a, b, c, why] of rows) {
      expect(new Set([a, b, c]).size).toBe(3);
      expect(why.length).toBeGreaterThan(12);
    }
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

const noon = (day: number) => new Date(2027, 0, day, 12, 0, 0).getTime();
function completeSet(start: Save, now: number, wrongAt: number[] = []): Save {
  let s = train(start, "Quick", now);
  for (let i = 0; i < 3; i++) {
    const ans = s.train!.items[i].answer;
    const pick = wrongAt.includes(i) ? (ans + 1) % 3 : ans;
    s = submit(s, pick, now + i * 100 + 10);
    s = nextTask(s, now + i * 100 + 20);
  }
  return s;
}

test("daily streak bonus preserves Day 1 totals and caps Day 2+/Day 7+ to once per day", () => {
  let s = fresh();
  for (let i = 0; i < 9; i++) s = completeSet(s, noon(1) + i * 1000);
  expect([s.lifetime, s.points, s.streak?.days, s.streak?.bestDays]).toEqual([
    270, 270, 1, 1,
  ]);
  expect(s.receipts.every((r) => r.bonus === undefined)).toBe(true);

  s = completeSet(s, noon(2));
  expect([s.lifetime, s.points, s.streak?.days, s.receipts[0].bonus]).toEqual([
    310, 310, 2, 10,
  ]);
  expect(s.streak?.bonusDay).toBe(localDay(noon(2)));

  s = completeSet(s, noon(2) + 5000);
  expect([s.lifetime, s.points, s.streak?.days, s.receipts[0].bonus]).toEqual([
    340,
    340,
    2,
    undefined,
  ]);

  for (let day = 3; day <= 6; day++) s = completeSet(s, noon(day));
  expect([s.streak?.days, s.receipts[0].bonus]).toEqual([6, 10]);

  const beforeDay7 = s.points;
  s = completeSet(s, noon(7));
  expect([
    s.points - beforeDay7,
    s.streak?.days,
    s.streak?.bestDays,
    s.receipts[0].bonus,
  ]).toEqual([50, 7, 7, 20]);

  const afterFirstDay7 = s.points;
  s = completeSet(s, noon(7) + 5000);
  expect([s.points - afterFirstDay7, s.receipts[0].bonus]).toEqual([
    30,
    undefined,
  ]);
});

test("missed day resets active streak, 0/3 does not extend streak, and answer streak resets on wrong or timeout", () => {
  let s = completeSet(fresh(), noon(1));
  expect(activeDailyStreak(s.streak, noon(1))).toBe(1);
  expect(activeDailyStreak(s.streak, noon(2))).toBe(1);
  expect(activeDailyStreak(s.streak, noon(3))).toBe(0);

  const zeroSet = completeSet(s, noon(2), [0, 1, 2]);
  expect([
    zeroSet.streak?.days,
    zeroSet.streak?.lastDay,
    zeroSet.streak?.answers,
    zeroSet.streak?.bestAnswers,
    zeroSet.receipts[0].bonus,
  ]).toEqual([1, localDay(noon(1)), 0, 3, undefined]);

  s = completeSet(s, noon(2));
  expect(s.streak?.days).toBe(2);
  s = completeSet(s, noon(4));
  expect([s.streak?.days, s.streak?.bestDays, s.receipts[0].bonus]).toEqual([
    1,
    2,
    undefined,
  ]);

  let a = train(fresh(), "Quick", noon(5));
  a = submit(a, a.train!.items[0].answer, noon(5) + 10);
  a = nextTask(a, noon(5) + 20);
  a = submit(a, a.train!.items[1].answer, noon(5) + 30);
  expect([a.streak?.answers, a.streak?.bestAnswers]).toEqual([2, 2]);
  a = nextTask(a, noon(5) + 40);
  a = submit(a, (a.train!.items[2].answer + 1) % 3, noon(5) + 50);
  expect([a.streak?.answers, a.streak?.bestAnswers]).toEqual([0, 2]);

  let q = train(a, "Quick", noon(5) + 1000);
  q = submit(q, q.train!.items[0].answer, noon(5) + 1010);
  expect(q.streak?.answers).toBe(1);
  q = nextTask(q, noon(5) + 1020);
  q = submit(q, q.train!.items[1].answer, noon(5) + 22000);
  expect([q.train?.pick, q.streak?.answers, q.streak?.bestAnswers]).toEqual([
    -1, 0, 2,
  ]);
});

test("legacy saves without streak migrate cleanly and malformed streak data is normalized", () => {
  const legacy = migrate({
    ...fresh(),
    schema: undefined,
    gold: 10,
    receipts: [{ id: 1, score: 3, mode: "Quick", xp: 30, gold: 15 }],
  });
  expect(legacy.streak).toBeUndefined();
  expect(activeDailyStreak(legacy.streak, noon(1))).toBe(0);

  const repaired = migrate({
    ...fresh(),
    streak: {
      days: -4,
      bestDays: 2,
      lastDay: "not-a-date",
      answers: Number.NaN,
      bestAnswers: 5,
      bonusDay: "bad",
    },
  });
  expect(repaired.streak).toEqual({
    days: 0,
    bestDays: 2,
    lastDay: "",
    answers: 0,
    bestAnswers: 5,
  });
  expect(migrate(repaired)).toEqual(repaired);
});
