import { fresh, fight, act, Save, Match } from "../data/profile";
import { pack, versus } from "./challenge";
import { recordWebMatch, attacked, rebuild, packet } from "./webHistory";
import { invitation } from "../characters/catalog";

test("defender perspective recomputes a leveled loss and swaps every turn", () => {
  const a = { ...fresh(), level: 2 },
    defense = pack(fresh());
  let s: Save = { ...a, battle: versus(a, defense) };
  for (const move of s.defense.plan) s = act(s, s.battle!, move);
  const game = s.battle!;
  const replay = packet("demo", game);
  const other = rebuild({
    key: replay.ticket,
    time: 1234,
    pair: [defense, { ...replay.attacker, rules: "pip.v2" }],
  });
  expect(game.log.at(-1)?.result).toBe("Victory");
  expect(other.log.at(-1)?.result).toBe("Defeat");
  expect(other.log.map((t) => t.after)).toEqual(
    game.log.map((t) => [t.after[1], t.after[0]]),
  );
  expect(other.earned).toBe(false);
  expect(other.finishedAt).toBe(1234);
  expect(() =>
    rebuild({
      key: "malformed",
      time: 0,
      pair: [defense, { ...defense, card: "invalid" }],
    }),
  ).toThrow();
});

test("player attacks survive the 50-match recent window and bot fights are excluded", () => {
  let s = fresh();
  const saved = { ...s.defense, fighter: { ...s.fighter, name: "Tide" } };
  for (let i = 0; i < 52; i++) {
    let m: Match = fight(s, i === 0 ? saved : undefined);
    for (const move of s.defense.plan) {
      s = recordWebMatch(s, act(s, m, move));
      m = s.battle!;
    }
  }
  expect(s.matches).toHaveLength(50);
  expect(s.matches.filter(attacked)).toEqual([]);
  expect(s.olderAttacks).toHaveLength(1);
  const enemy = s.olderAttacks![0].enemy;
  expect(invitation(enemy.fighter, enemy.plan)).toBe(
    invitation(saved.fighter, saved.plan),
  );
  expect(s.points).toBe(0);
});
