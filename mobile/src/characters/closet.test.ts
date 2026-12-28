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
    player.xp,
    player.gold,
    player.receipts.length,
    power(0),
    power(player.xp),
    power(1000),
  ]).toEqual([30, 15, 1, 3, 6, 12]);
  expect(act(player, fight(player), "basic").battle?.log[0].after[1].hp).toBe(
    9,
  );
});
test("every wearable can be applied and removed, purchased sets charge once", () => {
  let s = fresh();
  expect(wear(s, 6)).toBe(s);
  s = { ...s, gold: 200 };
  for (const [id, c] of collection.entries()) {
    const start = s.gold;
    s = wear(s, id);
    expect(s.fighter.form).toBe(c.form);
    for (const slot of slots) {
      s = wear(s, id, slot);
      expect(s.fighter.outfit?.[slot]).toBeUndefined();
      s = wear(s, id, slot);
      expect(s.fighter.outfit?.[slot]).toBe(id);
    }
    expect(s.gold).toBe(start - c.cost);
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
