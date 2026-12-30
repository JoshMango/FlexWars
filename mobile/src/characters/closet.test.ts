import { collection, forms, slots, wear } from "./closet";
import { fresh, fight, act } from "../data/profile";
import { invitation, parseInvite, starter } from "./catalog";
import { finishIntro, power } from "../game/lesson";
import { vesper } from "../game/duel";
import { readReturn, returnCode, saveDefense } from "../game/returns";

test("onboarding settles only once and leaves fair duels unchanged", () => {
  const player = finishIntro(fresh(), "Math");
  expect(finishIntro(player, "Colors")).toBe(player);
  expect([
    player.lifetime,
    player.points,
    player.receipts.length,
    power(0),
    power(player.lifetime),
    power(1000),
  ]).toEqual([30, 30, 1, 3, 6, 12]);
  expect(act(player, fight(player), "basic").battle?.log[0].after[1].hp).toBe(
    9,
  );
});
test("every wearable can be applied and removed, purchased sets charge once", () => {
  let s = fresh();
  expect(wear(s, 6)).toBe(s);
  s = { ...s, points: 300 };
  for (const [id, c] of collection.entries()) {
    const start = s.points;
    s = wear(s, id);
    expect(s.fighter.form).toBe("Pip");
    for (const slot of slots) {
      s = wear(s, id, slot);
      expect(s.fighter.outfit?.[slot]).toBeUndefined();
      s = wear(s, id, slot);
      expect(s.fighter.outfit?.[slot]).toBe(id);
    }
    expect(s.points).toBe(start - 2 * c.cost);
  }
});
test("all forms round trip in shared challenges and malicious gear is rejected", () => {
  for (const form of forms) {
    const f = { ...starter, form, outfit: { Head: 3, Face: 1, Torso: 4 } };
    const d = parseInvite(invitation(f, vesper))!;
    expect(d.fighter).toEqual(f);
    const s = saveDefense(fresh(), d);
    let g = fresh();
    for (const action of vesper) g = act(g, g.battle ?? fight(g, d), action);
    expect(readReturn(s, returnCode(g.battle!)!)?.match.player).toEqual(f);
  }
  for (const invalid of [
    { Head: -1 },
    { Arms: "6" },
    { Torso: 100 },
    { Legs: null },
    { raw: 5 },
  ])
    expect(
      parseInvite(invitation({ ...starter, outfit: invalid as never }, vesper)),
    ).toBeNull();
});

test("buying individual pieces discounts the remaining set without paying twice", () => {
  let s = { ...fresh(), points: 60, lifetime: 60 };
  s = wear(s, 4, "Head");
  expect(s.points).toBe(55);
  s = wear(s, 4, "Head");
  expect(s.points).toBe(55);
  s = wear(s, 4);
  expect(s.points).toBe(30);
  expect(wear(s, 4, "Face").points).toBe(30);
  expect(s.lifetime).toBe(60);
});
